import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { onRequestGet as priceAdjust } from '../functions/price-adjust.ts';
import { onRequestGet as returns } from '../functions/returns.ts';
import { routeHow } from '../server/howMatch.ts';
import { OFFICIAL_DECK } from '../server/officialDeckData.ts';
import { visitorCacheable } from '../server/pageCache.ts';

const FORBIDDEN = [
  'cancel netflix',
  'pause netflix',
  'cancel spotify premium',
  'cancel youtube premium',
  'cancel slack',
  'cancel notion',
  'cancel dropbox',
  'cancel grammarly',
  'cancel microsoft 365',
  'cancel 1password',
  'do not disturb on iphone',
  'dark mode on iphone',
  'turn off android notifications',
  'change windows notification settings',
  'chrome as the default browser',
  'clear the cache on android',
  'clear the cache in chrome',
  'default search engine in chrome',
  'dark mode on android',
  'do not disturb on android',
  'end my netflix membership',
  'steps to pause a netflix subscription',
  'unsubscribe from spotify premium',
  'stop my youtube premium membership',
  'cancel my dropbox plan',
  'disable notifications on my android phone',
  'make chrome the default browser on my computer',
  'switch on dark mode on my iphone',
  'turn do not disturb on for android',
];

interface Row {
  id: string;
  question: string;
  product: string;
  procedure: string;
  sources: { url: string; groups: { steps: string[] }[] }[];
}

test('the how-intent set is thirty new stored cards', () => {
  const rows = JSON.parse(readFileSync(new URL('../bench/browser/h2h-how-intent-2026-12-11.json', import.meta.url), 'utf8')) as Row[];
  assert.equal(rows.length, 30);
  const seen = new Set<string>();
  for (const row of rows) {
    const key = row.question.toLowerCase();
    assert.equal(seen.has(key), false);
    seen.add(key);
    assert.equal(FORBIDDEN.includes(key), false);
    const route = routeHow(row.question, OFFICIAL_DECK);
    if (row.id === 'figma-plugin-cancel') {
      assert.equal(route?.kind, 'missing');
      continue;
    }
    assert.equal(route?.kind, 'card', row.question);
    if (route?.kind !== 'card') continue;
    assert.equal(route.card.product, row.product);
    assert.equal(route.card.procedure, row.procedure);
    if (row.id === 'figma-downgrade') {
      const steps = route.card.sources.flatMap((source) => source.groups.flatMap((group) => [group.label ?? '', ...group.steps])).join('\n');
      assert.equal(route.card.sources[0]?.url, row.sources[0]?.url);
      assert.match(steps, /Downgrade from the Professional plan/);
      assert.match(steps, /locate the Professional team/);
      assert.match(steps, /Downgrade from the Organization or Enterprise plan/);
      assert.match(steps, /contact our support team/);
      continue;
    }
    if (row.id === 'intercom-downgrade' || row.id === 'copper-downgrade') {
      const steps = route.card.sources.flatMap((source) => source.groups.flatMap((group) => group.steps)).join('\n');
      assert.match(steps, row.id === 'intercom-downgrade' ? /Change plan/ : /downgrade your subscription/i);
      assert.doesNotMatch(steps, /Remove Teammate|To upgrade your subscription/);
      continue;
    }
    assert.deepEqual(row.sources.map((source) => source.url), route.card.sources.map((source) => source.url));
    assert.deepEqual(
      row.sources.flatMap((source) => source.groups.flatMap((group) => group.steps)),
      route.card.sources.flatMap((source) => source.groups.flatMap((group) => group.steps)),
    );
  }
});

test('dated lookups stay on the function and are not cached', async () => {
  const routes = JSON.parse(readFileSync(new URL('../public/_routes.json', import.meta.url), 'utf8')) as { include: string[]; exclude?: string[] };
  assert.equal(routes.include.includes('/returns'), true);
  assert.equal(routes.include.includes('/price-adjust'), true);
  assert.equal(routes.include.includes('/a/*'), true);
  assert.equal((routes.exclude ?? []).includes('/returns'), false);
  assert.equal(visitorCacheable(new Request('https://zo.fyi/a/what-does-squarespace-basic-cost-now-b941b126')), true);
  assert.equal(visitorCacheable(new Request('https://zo.fyi/returns')), true);
  assert.equal(visitorCacheable(new Request('https://zo.fyi/returns?retailer=Target&date=2026-12-01')), false);
  assert.equal(visitorCacheable(new Request('https://zo.fyi/price-adjust?retailer=Walmart&date=2026-11-20')), false);
  assert.equal(visitorCacheable(new Request('https://zo.fyi/api/stream')), false);
  const bare = await returns({ request: new Request('https://zo.fyi/returns') } as Parameters<typeof returns>[0]);
  assert.equal(bare.headers.get('cache-control'), 'public, max-age=60, must-revalidate');
  const lookup = await returns({ request: new Request('https://zo.fyi/returns?retailer=Target&date=2026-12-01') } as Parameters<typeof returns>[0]);
  assert.equal(lookup.headers.get('cache-control'), 'private, no-store');
  assert.equal(lookup.headers.get('cdn-cache-control'), 'no-store');
  const adjust = await priceAdjust({ request: new Request('https://zo.fyi/price-adjust?retailer=Walmart&date=2026-11-20') } as Parameters<typeof priceAdjust>[0]);
  assert.equal(adjust.headers.get('cdn-cache-control'), 'no-store');
});
