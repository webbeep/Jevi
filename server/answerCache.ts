import { answerCacheUrl } from '../shared/answerKey';
import { priceSentenceIncomplete } from '../shared/blankPrice';
import { followupSlug } from '../shared/publicPage';
import { cacheTier, TIER_TTL_S } from '../shared/cacheTtl';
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
}): Promise<Response> {
  const cache = o.cache === undefined ? defaultCache() : o.cache;
  if (o.req.kind === 'followup') return followupStream(o);
  if (o.req.kind !== 'search') return sseResponse(o.run, { headers: { 'X-ZO-Cache': 'SKIP' } });
  const query = o.req.query;

  const key = new Request(answerCacheUrl({ query, freshness: o.req.freshness, context: o.req.context }));
  const bypass = cacheBypass(o.request, o.env);
  const refresh = wantsRefresh(o.request);
  const tier = cacheTier(o.req.query, o.req.freshness);
  const ttl = TIER_TTL_S[tier];
  if (cache && !bypass && !refresh) {
    try {
      const hit = await cache.match(key);
      if (hit) {
        const text = await hit.text();
        if (!priceSentenceIncomplete(text)) {
          return new Response(text, { headers: { ...HIT_HEADERS, 'X-ZO-TTL': `${tier}:${ttl}` } });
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
      let doneAt = -1;
      for (let i = frames.length - 1; i >= 0; i -= 1) {
        if (frames[i]?.startsWith('event: done\n')) {
          doneAt = i;
          break;
        }
      }
      if (!sawDone || sawError || !sawNode || extractive || doneAt < 0) return;
      // A correction can follow done. Store the answer through done, or the entry is never saved.
      frames.splice(doneAt + 1);
      const saved = frames.join('');
      const jobs: Promise<unknown>[] = [];
      if (!priceSentenceIncomplete(saved)) {
        jobs.push(savePublicAnswer(o.env, query, frames).catch(() => undefined));
      }
      if (cache && !priceSentenceIncomplete(saved)) {
        jobs.push(
          cache
            .put(
              key,
              new Response(saved, {
                headers: { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': `public, max-age=${ttl}` },
              }),
            )
            .catch(() => undefined),
        );
      }
      const pending = Promise.all(jobs);
      if (o.waitUntil) o.waitUntil(pending);
    },
    {
      headers: { 'X-ZO-Cache': bypass ? 'BYPASS' : refresh ? 'REFRESH' : 'MISS', 'X-ZO-TTL': `${tier}:${ttl}` },
      onFrame: (event, frame) => {
        frames.push(frame);
        if (event === 'node') sawNode = true;
        else if (event === 'error') sawError = true;
        else if (event === 'done') sawDone = true;
      },
    },
  );
}
