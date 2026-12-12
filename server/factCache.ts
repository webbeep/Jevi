/**
 * Cache API for the public fact pages only.
 * The key includes an epoch so a deploy does not serve the previous body.
 * This is not Workers Cache (`cache.enabled`), which would bill every request.
 */

export const FACT_CACHE_EPOCH = '41';

const FACT_PATH = /^\/(?:cards|llms\.txt|traps|api|domains(?:\.md)?|postage(?:\.md)?|2027(?:\.md)?|changes(?:\.md|\/2027-01(?:\.md)?)?|superseded(?:\.md)?|rules(?:\.md)?|price-changes(?:\.md)?|returns(?:\.md|\.ics)?|price-adjust(?:\.md)?|deals(?:\.md)?|q\/[a-z0-9-]{8,80}|seats(?:\/[a-z0-9-]{2,40}(?:\.md)?)?|price\/[a-z0-9-]{4,80})$/;

export function factCachePath(pathname: string): boolean {
  return FACT_PATH.test(pathname);
}

/** Lookup key. The host is part of the key so one deployment URL cannot fill another. A source stamp makes a changed official page a different key. */
export function factCacheRequest(pathname: string, host: string, stamp?: { hash: string; date: string }): Request {
  const name = host.toLowerCase().replace(/[^a-z0-9.-]/g, '') || 'unknown';
  const source = stamp ? `&src=${stamp.hash}&asof=${encodeURIComponent(stamp.date)}` : '';
  return new Request(`https://fact-cache.zo.internal${pathname}?epoch=${FACT_CACHE_EPOCH}&host=${name}${source}`);
}

export function factCacheStatus(response: Response, status: 'HIT' | 'MISS'): Response {
  const headers = new Headers(response.headers);
  headers.set('x-zo-fact-cache', status);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

/** Body stored for a later HIT. The HIT/MISS mark is not part of that body. */
export function factCacheStore(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.delete('x-zo-fact-cache');
  headers.delete('set-cookie');
  if (!headers.has('cache-control')) headers.set('cache-control', 'public, max-age=600');
  headers.set('cache-tag', 'zo-fact');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

function defaultCache(): Cache | undefined {
  if (typeof caches === 'undefined' || !caches.default) return undefined;
  return caches.default;
}

/** A dated lookup stays uncached so the counter still runs. */
export function factCacheable(request: Request, pathname: string): boolean {
  if (request.method !== 'GET') return false;
  if (new URL(request.url).search !== '') return false;
  return factCachePath(pathname);
}

/** A stored body for this path. `x-zo-refresh: 1` deletes it in this data center first. */
export async function readFactCache(request: Request, pathname: string, stamp?: { hash: string; date: string }): Promise<Response | undefined> {
  if (!factCacheable(request, pathname)) return undefined;
  const cache = defaultCache();
  if (!cache) return undefined;
  const key = factCacheRequest(pathname, new URL(request.url).hostname, stamp);
  if (request.headers.get('x-zo-refresh') === '1') {
    await cache.delete(key);
    return undefined;
  }
  const hit = await cache.match(key);
  if (!hit) return undefined;
  return factCacheStatus(hit, 'HIT');
}

/** Store a 200 fact page and mark this response MISS. A failed put still returns the page. */
export async function storeFactCache(request: Request, pathname: string, response: Response, stamp?: { hash: string; date: string }): Promise<Response> {
  if (!factCacheable(request, pathname) || response.status !== 200) return response;
  if (response.headers.has('set-cookie')) return response;
  if ((response.headers.get('vary') ?? '').trim() === '*') return response;
  const cache = defaultCache();
  if (!cache) return response;
  const key = factCacheRequest(pathname, new URL(request.url).hostname, stamp);
  try {
    await cache.put(key, factCacheStore(response.clone()));
  } catch {
    return factCacheStatus(response, 'MISS');
  }
  return factCacheStatus(response, 'MISS');
}
