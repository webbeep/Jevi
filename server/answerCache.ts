import { answerCacheUrl } from '../shared/answerKey';
import { followupSlug } from '../shared/publicPage';
import { cacheTier, freshForS, keepForS } from '../shared/cacheTtl';
import { savePublicAnswer } from './publicAnswer';
import { type Send, sseResponse } from './sse';
import type { StreamRequest } from './stream';
import { cacheBypass, testForce, wantsRefresh } from './token';
import type { Env } from './util';

export interface CacheLike {
  match(req: Request): Promise<Response | undefined>;
  put(req: Request, res: Response): Promise<void>;
}

function defaultCache(): CacheLike | null {
  if (typeof caches === 'undefined' || !caches.default) return null;
  return caches.default;
}

const HIT_HEADERS = {
  'content-type': 'text/event-stream; charset=utf-8',
  'cache-control': 'no-cache, no-transform',
  'x-accel-buffering': 'no',
  'X-ZO-Cache': 'HIT',
};

const refilling = new Set<string>();

function savedAgeS(hit: Response): number {
  const savedAt = Number(hit.headers.get('x-zo-saved-at'));
  if (!Number.isFinite(savedAt) || savedAt <= 0) return 0;
  return Math.max(0, (Date.now() - savedAt) / 1000);
}

/**
 * A follow-up's card gets its own share page: its `done` carries the path, and the finished card is published
 * there, so sharing the second card opens that card instead of the conversation's first question. Only a card
 * this stream wrote is published; a picker, an error or a degraded answer is not.
 */
function followupStream(o: { request: Request; env: Env; req: StreamRequest; run: (send: Send) => Promise<void>; waitUntil?: (p: Promise<unknown>) => void }): Response {
  const question = o.req.kind === 'followup' ? o.req.question.trim() : '';
  const slug = followupSlug(question, crypto.randomUUID().replace(/-/g, ''));
  const frames: string[] = [];
  let sawNode = false;
  let sawError = false;
  let skip = false;
  let published = false;
  return sseResponse(
    async (send) => {
      const wrapped: Send = (event, data) => {
        if (event === 'notice') skip = true;
        if (event === 'done' && data !== null && typeof data === 'object') {
          const done = data as { degraded?: unknown; choices?: unknown };
          if (done.degraded === true || Array.isArray(done.choices)) skip = true;
          if (question && sawNode && !sawError && !skip) {
            published = true;
            send(event, { ...data, share: `/a/${slug}` });
            return;
          }
        }
        send(event, data);
      };
      await o.run(wrapped);
      if (!published || testForce(o.request, o.env)) return;
      const saved = savePublicAnswer(o.env, question, frames, slug).catch(() => undefined);
      if (o.waitUntil) o.waitUntil(saved);
      await saved;
    },
    {
      headers: { 'X-ZO-Cache': 'SKIP' },
      onFrame: (event, frame) => {
        frames.push(frame);
        if (event === 'node') sawNode = true;
        if (event === 'error') sawError = true;
      },
    },
  );
}

/**
 * Serves a search stream from the answer cache when the same query already finished.
 * Only `kind: 'search'` is cacheable. Hits replay the stored SSE bytes unchanged.
 */
export async function serveStream(o: {
  request: Request;
  env: Env;
  req: StreamRequest;
  run: (send: Send) => Promise<void>;
  waitUntil?: (p: Promise<unknown>) => void;
  cache?: CacheLike | null;
  /** Internal: write a fresh card without reading the one already stored. */
  refill?: boolean;
}): Promise<Response> {
  const cache = o.cache === undefined ? defaultCache() : o.cache;
  if (o.req.kind === 'followup') return followupStream(o);
  if (o.req.kind !== 'search') return sseResponse(o.run, { headers: { 'X-ZO-Cache': 'SKIP' } });
  const query = o.req.query;

  const key = new Request(answerCacheUrl({ query, freshness: o.req.freshness, context: o.req.context }));
  const bypass = cacheBypass(o.request, o.env);
  const refresh = wantsRefresh(o.request);
  const tier = cacheTier(o.req.query, o.req.freshness);
  const fresh = freshForS(query, o.req.freshness);
  const keep = keepForS(query, o.req.freshness);
  if (cache && !bypass && !refresh && !o.refill) {
    try {
      const hit = await cache.match(key);
      if (hit) {
        const ageS = savedAgeS(hit);
        if (ageS <= keep) {
          if (ageS > fresh && o.waitUntil && !refilling.has(key.url)) {
            refilling.add(key.url);
            const job = serveStream({ ...o, cache, refill: true })
              .then((res) => res.arrayBuffer())
              .finally(() => refilling.delete(key.url));
            o.waitUntil(job);
          }
          const state = ageS > fresh ? 'STALE' : 'HIT';
          return new Response(hit.body, { headers: { ...HIT_HEADERS, 'X-ZO-Cache': state, 'X-ZO-TTL': `${tier}:${fresh}` } });
        }
      }
    } catch {
      /* treat a broken cache as a miss */
    }
  }

  const frames: string[] = [];
  let sawDone = false;
  let sawError = false;
  let sawNode = false;
  let extractive = false;

  return sseResponse(
    async (send) => {
      const wrapped: Send = (event, data) => {
        if (event === 'done' && data !== null && typeof data === 'object' && (data as { engine?: unknown }).engine === 'extractive') extractive = true;
        // T424: never cache a degraded answer (no-sources notice, or a degraded search/done payload).
        if (event === 'notice' || ((event === 'search' || event === 'done') && data !== null && typeof data === 'object' && (data as { degraded?: unknown }).degraded === true)) extractive = true;
        // A card written from a live scoreboard is stale in minutes: never cache it or publish it as a page.
        if (event === 'done' && data !== null && typeof data === 'object' && (data as { live?: unknown }).live === true) extractive = true;
        // T444: a disambiguation turn has no card; never cache it.
        if (event === 'done' && data !== null && typeof data === 'object' && Array.isArray((data as { choices?: unknown }).choices)) extractive = true;
        send(event, data);
      };
      await o.run(wrapped);
      if (o.request.headers.get('x-zo-retry') === '1') return;
      // Forced QA faults never write a cache.
      if (testForce(o.request, o.env)) return;
      const last = frames.at(-1);
      if (!sawDone || sawError || !sawNode || extractive || !last?.startsWith('event: done\n')) return;
      const jobs: Promise<unknown>[] = [
        savePublicAnswer(o.env, query, frames).catch(() => undefined),
      ];
      if (cache) {
        jobs.push(
          cache
            .put(
              key,
              new Response(frames.join(''), {
                headers: {
                  'content-type': 'text/event-stream; charset=utf-8',
                  'cache-control': `public, max-age=${keep}`,
                  'x-zo-saved-at': String(Date.now()),
                },
              }),
            )
            .catch(() => undefined),
        );
      }
      const pending = Promise.all(jobs);
      if (o.waitUntil) o.waitUntil(pending);
      if (o.refill) await pending;
    },
    {
      headers: { 'X-ZO-Cache': bypass ? 'BYPASS' : refresh ? 'REFRESH' : 'MISS', 'X-ZO-TTL': `${tier}:${fresh}` },
      onFrame: (event, frame) => {
        frames.push(frame);
        if (event === 'node') sawNode = true;
        else if (event === 'error') sawError = true;
        else if (event === 'done') sawDone = true;
      },
    },
  );
}
