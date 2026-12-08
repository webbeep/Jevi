import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FACT_CACHE_EPOCH, factCachePath, factCacheRequest, factCacheStatus, factCacheStore } from '../server/factCache.ts';

test('fact cache covers the public fact paths and not the ask path', () => {
  assert.equal(factCachePath('/cards'), true);
  assert.equal(factCachePath('/llms.txt'), true);
  assert.equal(factCachePath('/traps'), true);
  assert.equal(factCachePath('/price/chase-freedom-flex-annual-fee'), true);
  assert.equal(factCachePath('/price'), false);
  assert.equal(factCachePath('/price/chase-freedom-flex-annual-fee.md'), false);
  assert.equal(factCachePath('/api/stream'), false);
  assert.equal(factCachePath('/'), false);
});

test('the cache key changes when the epoch changes and ignores the public host', () => {
  const key = factCacheRequest('/cards');
  assert.equal(key.method, 'GET');
  assert.equal(key.url, `https://fact-cache.zo.internal/cards?epoch=${FACT_CACHE_EPOCH}`);
  assert.equal(new URL(key.url).searchParams.get('epoch'), FACT_CACHE_EPOCH);
});

test('a stored body omits the hit mark and a served response names HIT or MISS', async () => {
  const page = new Response('same body', { headers: { 'content-type': 'text/html', 'cache-control': 'public, max-age=600' } });
  const stored = factCacheStore(page.clone());
  assert.equal(await stored.text(), 'same body');
  assert.equal(stored.headers.get('x-zo-fact-cache'), null);
  assert.equal(stored.headers.get('cache-tag'), 'zo-fact');
  const miss = factCacheStatus(page, 'MISS');
  assert.equal(miss.headers.get('x-zo-fact-cache'), 'MISS');
  assert.equal(await miss.text(), 'same body');
});
