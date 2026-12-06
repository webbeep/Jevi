import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { DATA_ATTRIBUTION, DATA_HEADLINE, dataPageHtml, pricesDocument, type PublicPrice } from '../shared/dataPage.ts';
import { dataProbeCounts, noteDataFetch, saveAccessRequest } from '../server/dataAccess.ts';
import type { Env } from '../server/util.ts';
import { d1Prepare } from './d1mem.ts';

function page(n: number): PublicPrice {
  return { slug: `plan-${n}`, product: `Product ${n}`, plan: 'Pro', amount: n, period: 'month', checked: '2026-12-06' };
}

test('the data page shows the offer, five rows, and a form that does not send mail', () => {
  const html = dataPageHtml([1, 2, 3, 4, 5, 6].map(page), false);
  assert.equal(html.includes(DATA_HEADLINE.replace(/&/g, '&amp;')), true);
  assert.equal(html.includes('Product 5'), true);
  assert.equal(html.includes('Product 6'), false);
  assert.equal(html.includes('name="email"'), true);
  assert.equal(html.includes('name="use_case"'), true);
  assert.equal(html.includes('mailto:'), false);
  const doc = pricesDocument([page(1)]);
  assert.equal(doc.attribution, DATA_ATTRIBUTION);
  assert.equal(doc.prices[0]?.slug, 'plan-1');
});

test('an access request is stored and a prices.json fetch is counted by kind', async () => {
  const db = new DatabaseSync(':memory:');
  const env = { DB: { prepare: (sql: string) => d1Prepare(db, sql) } } as unknown as Env;
  assert.equal(await saveAccessRequest(env, 'not-an-email', null), false);
  assert.equal(await saveAccessRequest(env, 'buyer@example.com', 'internal dashboard'), true);
  await noteDataFetch(env, 'human', 'abc123');
  await noteDataFetch(env, 'human', 'abc123');
  await noteDataFetch(env, 'human', 'anon');
  await noteDataFetch(env, 'crawler', 'gptbot');
  const counts = await dataProbeCounts(env);
  assert.equal(counts.requests, 1);
  assert.equal(counts.humanHits, 3);
  assert.equal(counts.distinctHumans, 1);
  assert.equal(counts.crawlerHits, 1);
  const stored = db.prepare('SELECT email FROM data_access').get() as { email: string };
  assert.equal(stored.email, 'buyer@example.com');
});
