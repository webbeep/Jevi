/** Short edge TTL. A deploy replaces static files immediately; a function response expires in a minute. */

export const SHORT_CACHE = 'public, max-age=60, must-revalidate';
export const EDGE_CACHE = 'public, max-age=60';

export function pageCacheHeaders(contentType: string, extra: Record<string, string> = {}): Record<string, string> {
  return {
    'content-type': contentType,
    'cache-control': SHORT_CACHE,
    'cdn-cache-control': EDGE_CACHE,
    ...extra,
  };
}

/** HEAD keeps the GET status and headers and sends no body. */
export function headResponse(response: Response): Response {
  return new Response(null, { status: response.status, headers: response.headers });
}

/** A dated lookup has to run the counter, so the edge must not keep the response. */
export function lookupHeaders(contentType: string): Record<string, string> {
  return {
    'content-type': contentType,
    'cache-control': 'private, no-store',
    'cdn-cache-control': 'no-store',
  };
}

const VISITOR_PATH = /^\/(?:a\/[a-z0-9.-]{8,140}|returns(?:\.md)?|price-adjust(?:\.md)?|deals(?:\.md)?)$/;

/** Bare answer and lookup pages. A query string is a dated lookup and stays uncached. */
export function visitorCacheable(request: Request): boolean {
  if (request.method !== 'GET' && request.method !== 'HEAD') return false;
  const url = new URL(request.url);
  if (url.search !== '') return false;
  return VISITOR_PATH.test(url.pathname);
}

function visitorKey(request: Request, sha: string | undefined): Request {
  const url = new URL(request.url);
  url.search = '';
  if (sha) url.searchParams.set('built', sha);
  return new Request(url.toString(), { method: 'GET' });
}

function edgeCache(): Cache | undefined {
  const holder = (globalThis as { caches?: { default?: Cache } }).caches;
  return holder?.default;
}

/** A stored bare page for this deploy. The key includes the commit, so the next deploy misses. */
export async function readVisitorCache(request: Request, sha: string | undefined): Promise<Response | undefined> {
  if (!visitorCacheable(request)) return undefined;
  const cache = edgeCache();
  if (!cache) return undefined;
  const key = visitorKey(request, sha);
  if (request.headers.get('x-zo-refresh') === '1') {
    await cache.delete(key);
    return undefined;
  }
  const hit = await cache.match(key);
  return hit ?? undefined;
}

export function storeVisitorCache(request: Request, response: Response, sha: string | undefined, waitUntil?: (promise: Promise<unknown>) => void): void {
  if (!visitorCacheable(request) || response.status !== 200) return;
  if (response.headers.has('set-cookie')) return;
  const cache = edgeCache();
  if (!cache) return;
  const headers = new Headers(response.headers);
  headers.delete('set-cookie');
  headers.delete('cf-cache-status');
  headers.set('cache-control', SHORT_CACHE);
  headers.set('cdn-cache-control', EDGE_CACHE);
  const put = cache.put(visitorKey(request, sha), new Response(response.clone().body, { status: response.status, headers }));
  if (waitUntil) waitUntil(put.catch(() => undefined));
  else put.catch(() => undefined);
}
