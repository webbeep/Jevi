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

/** A dated lookup has to run the counter, so the edge must not keep the response. */
export function lookupHeaders(contentType: string): Record<string, string> {
  return {
    'content-type': contentType,
    'cache-control': 'private, no-store',
    'cdn-cache-control': 'no-store',
  };
}
