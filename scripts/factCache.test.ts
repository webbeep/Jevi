import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FACT_CACHE_EPOCH, factCachePath, factCacheRequest, factCacheStatus, factCacheStore, factCacheable } from '../server/factCache.ts';

test('fact cache covers the public fact paths and not the ask path', () => {
  assert.equal(factCachePath('/cards'), true);
  assert.equal(factCachePath('/llms.txt'), true);
  assert.equal(factCachePath('/traps'), true);
  assert.equal(factCachePath('/seats'), true);
  assert.equal(factCachePath('/seats/wrike'), true);
  assert.equal(factCachePath('/seats/help-scout.md'), true);
  assert.equal(factCachePath('/seats/'), false);
  assert.equal(factCachePath('/domains'), true);
  assert.equal(factCachePath('/domains.md'), true);
  assert.equal(factCachePath('/postage'), true);
  assert.equal(factCachePath('/postage.md'), true);
  assert.equal(factCachePath('/2027'), true);
  assert.equal(factCachePath('/2027.md'), true);
  assert.equal(factCachePath('/changes'), true);
  assert.equal(factCachePath('/changes.md'), true);
  assert.equal(factCachePath('/changes/2027-01'), true);
  assert.equal(factCachePath('/changes/2027-01.md'), true);
  assert.equal(factCachePath('/api'), true);
  assert.equal(factCachePath('/superseded'), true);
  assert.equal(factCachePath('/superseded.md'), true);
  assert.equal(factCachePath('/rules'), true);
  assert.equal(factCachePath('/rules.md'), true);
  assert.equal(factCachePath('/price-changes'), true);
  assert.equal(factCachePath('/price-changes.md'), true);
  assert.equal(factCachePath('/price-check'), false);
  assert.equal(factCachePath('/q/price-peacock-select-monthly'), true);
  assert.equal(factCachePath('/q/'), false);
  assert.equal(factCachePath('/changes/feed.xml'), false);
  assert.equal(factCachePath('/price/chase-freedom-flex-annual-fee'), true);
  assert.equal(factCachePath('/price'), false);
  assert.equal(factCachePath('/price/chase-freedom-flex-annual-fee.md'), false);
  assert.equal(factCachePath('/api/stream'), false);
  assert.equal(factCachePath('/api/v1/answer'), false);
  assert.equal(factCachePath('/'), false);
  assert.equal(factCachePath('/returns'), true);
  assert.equal(factCachePath('/returns.md'), true);
  assert.equal(factCachePath('/price-adjust'), true);
  assert.equal(factCachePath('/price-adjust.md'), true);
  assert.equal(factCachePath('/deals'), true);
  assert.equal(factCachePath('/deals.md'), true);
  assert.equal(factCacheable(new Request('https://zo.fyi/returns'), '/returns'), true);
  assert.equal(factCacheable(new Request('https://zo.fyi/returns?retailer=Target&date=2026-12-01'), '/returns'), false);
  assert.equal(factCacheable(new Request('https://zo.fyi/price-adjust?retailer=Walmart&date=2026-11-20'), '/price-adjust'), false);
});

test('the cache key includes the epoch and the host', () => {
  const live = factCacheRequest('/cards', 'zo.fyi');
  const preview = factCacheRequest('/cards', '66584189.zo2.pages.dev');
  assert.equal(live.method, 'GET');
  assert.equal(new URL(live.url).searchParams.get('epoch'), FACT_CACHE_EPOCH);
  assert.equal(new URL(live.url).searchParams.get('host'), 'zo.fyi');
  assert.notEqual(live.url, preview.url);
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
