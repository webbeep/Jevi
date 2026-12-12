/**
 * Precomputed answers for question pages and catalog price/rule facts.
 * A stored answer is reused only when its source hash and date still match.
 * A mismatch is a miss: the caller takes the normal path and does not receive the old body.
 * This uses the Cache API. It does not enable Workers Cache (`cache.enabled`).
 */

import { sameStamp, type SourceStamp } from '../shared/sourceStamp';

export const EDGE_ANSWER_EPOCH = '38';

export interface EdgeCache {
  match(req: Request): Promise<Response | undefined>;
  put(req: Request, res: Response): Promise<void>;
  delete(req: Request): Promise<boolean>;
}

interface Stored<T> {
  hash: string;
  date: string;
  answer: T;
}

const memory = new Map<string, Stored<unknown>>();

function defaultCache(): EdgeCache | undefined {
  if (typeof caches === 'undefined' || !caches.default) return undefined;
  const cache = caches.default;
  return {
    match: (req) => cache.match(req),
    put: (req, res) => cache.put(req, res),
    delete: (req) => cache.delete(req),
  };
}

export function edgeAnswerRequest(id: string, host: string): Request {
  const name = host.toLowerCase().replace(/[^a-z0-9.-]/g, '') || 'catalog';
  const key = encodeURIComponent(id).slice(0, 180);
  return new Request(`https://edge-answer.zo.internal/${EDGE_ANSWER_EPOCH}/${key}?host=${name}`);
}

function parseStored<T>(raw: string): Stored<T> | undefined {
  try {
    const parsed = JSON.parse(raw) as Stored<T>;
    if (!parsed || typeof parsed.hash !== 'string' || typeof parsed.date !== 'string' || !('answer' in parsed)) return undefined;
    return parsed;
  } catch {
    return undefined;
  }
}

/** The stored answer, or nothing when the source hash or date differs. The old body is not returned. */
export async function readEdgeAnswer<T>(id: string, stamp: SourceStamp, cache?: EdgeCache | null, host = 'catalog'): Promise<T | undefined> {
  const local = memory.get(id) as Stored<T> | undefined;
  if (local) {
    if (!sameStamp(local, stamp)) {
      memory.delete(id);
    } else {
      return local.answer;
    }
  }
  const edge = cache === undefined ? defaultCache() : cache;
  if (!edge) return undefined;
  const key = edgeAnswerRequest(id, host);
  let hit: Response | undefined;
  try {
    hit = await edge.match(key);
  } catch {
    return undefined;
  }
  if (!hit) return undefined;
  const stored = parseStored<T>(await hit.text());
  if (!stored || !sameStamp(stored, stamp)) {
    try {
      await edge.delete(key);
    } catch {
      /* a failed delete still does not serve the old body */
    }
    return undefined;
  }
  memory.set(id, stored);
  return stored.answer;
}

/** True when a stored answer exists and its source no longer matches. The old answer is dropped. */
export async function edgeAnswerStale(id: string, stamp: SourceStamp, cache?: EdgeCache | null, host = 'catalog'): Promise<boolean> {
  const local = memory.get(id) as Stored<unknown> | undefined;
  if (local && !sameStamp(local, stamp)) {
    memory.delete(id);
    return true;
  }
  const edge = cache === undefined ? defaultCache() : cache;
  if (!edge) return false;
  const key = edgeAnswerRequest(id, host);
  let hit: Response | undefined;
  try {
    hit = await edge.match(key);
  } catch {
    return false;
  }
  if (!hit) return false;
  const stored = parseStored<unknown>(await hit.text());
  if (stored && sameStamp(stored, stamp)) return false;
  try {
    await edge.delete(key);
  } catch {
    /* still a miss */
  }
  return true;
}

export async function writeEdgeAnswer<T>(id: string, stamp: SourceStamp, answer: T, cache?: EdgeCache | null, host = 'catalog'): Promise<void> {
  const stored: Stored<T> = { hash: stamp.hash, date: stamp.date, answer };
  memory.set(id, stored);
  const edge = cache === undefined ? defaultCache() : cache;
  if (!edge) return;
  const key = edgeAnswerRequest(id, host);
  try {
    await edge.put(key, new Response(JSON.stringify(stored), {
      headers: {
        'content-type': 'application/json',
        'cache-control': 'public, max-age=600',
        'x-zo-source-hash': stamp.hash,
        'x-zo-source-date': stamp.date,
      },
    }));
  } catch {
    /* the memory copy still serves this isolate */
  }
}

/** Test hook. Production isolates fill the map by storing answers. */
export function clearEdgeAnswers(): void {
  memory.clear();
}
