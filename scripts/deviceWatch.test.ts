import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dropWatch, priceNearPlan, readWatches, upsertWatch, watchNote, type DeviceWatch } from '../shared/deviceWatch.ts';
import { watchCronAuthorized } from '../server/watchRead.ts';

const saved: DeviceWatch = {
  url: 'https://www.vendor.example/pricing',
  host: 'vendor.example',
  plan: 'Pro',
  price: 7.99,
  currency: 'USD',
  on: '2026-12-05',
};

test('a watch note names the date or the change and the source', () => {
  assert.equal(watchNote(saved, null), 'Same as Dec 5 · vendor.example');
  assert.equal(
    watchNote(saved, { price: 7.99, at: '2026-12-06T13:15:00.000Z' }),
    'Same as Dec 6 · vendor.example',
  );
  assert.equal(
    watchNote(saved, { price: 9.99, at: '2026-12-06T13:15:00.000Z' }),
    'Changed: $7.99 → $9.99 · vendor.example',
  );
  assert.equal(watchNote(saved, null).includes('?'), false);
});

test('the device record keeps the vendor page and drops a bad row', () => {
  const raw = upsertWatch(null, saved);
  assert.equal(readWatches(raw).length, 1);
  assert.equal(readWatches(dropWatch(raw, saved.url, saved.plan)).length, 0);
  const junk = JSON.stringify([{ url: 'not a url', plan: 'Pro', price: 1, currency: 'USD', on: '2026-12-05' }]);
  assert.equal(readWatches(junk).length, 0);
});

test('the daily check rejects a missing secret', () => {
  assert.equal(watchCronAuthorized(null, undefined), false);
  assert.equal(watchCronAuthorized('present', undefined), false);
  assert.equal(watchCronAuthorized('present', ''), false);
  assert.equal(watchCronAuthorized('nope', 'expected'), false);
  assert.equal(watchCronAuthorized('expected', 'expected'), true);
});

test('a reread takes the price beside the plan', () => {
  const html = '<p>Pro plan is $9.99 per month. Save $20 when you switch.</p>';
  assert.equal(priceNearPlan(html, 'Pro'), 9.99);
  assert.equal(priceNearPlan('<p>Pro. Save $20 today.</p>', 'Pro'), undefined);
});
