import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { onRequestGet } from '../functions/ship-by.ts';
import { postageAsk } from '../shared/postage.ts';
import { SHIP_BY_ANSWER, SHIP_BY_PAGE, shipByAnswer, shipByAsk } from '../shared/shipBy.ts';

test('a USPS holiday deadline uses the stored send-by dates', () => {
  const questions = [
    'What is the last day to ship a package for Christmas with USPS?',
    'What is the USPS holiday shipping deadline?',
  ];
  for (const question of questions) {
    assert.equal(shipByAsk(question), true, question);
    assert.equal(postageAsk(question), false, question);
  }
  assert.equal(SHIP_BY_ANSWER.startsWith('Thursday, Dec. 17'), true);
  assert.equal(SHIP_BY_ANSWER.includes('Friday, Dec. 18'), true);
  assert.equal(SHIP_BY_ANSWER.includes('Saturday, Dec. 19'), true);
  assert.equal(SHIP_BY_ANSWER.includes('not in the checked list'), false);
  assert.equal(shipByAsk('How much is a USPS Priority Mail flat rate envelope?'), false);
  assert.equal(postageAsk('How much is a USPS Priority Mail flat rate envelope?'), true);
  assert.equal(shipByAsk('usps priority mail send by date for christmas'), true);
  assert.equal(shipByAnswer('usps priority mail send by date for christmas').startsWith('Friday, Dec. 18'), true);
  assert.equal(shipByAnswer('Priority Mail holiday deadline USPS 2026').startsWith('Friday, Dec. 18'), true);
  const latest = shipByAnswer('latest date to mail a package to arrive before Christmas USPS');
  assert.equal(latest.startsWith('Thursday, Dec. 17'), true);
  assert.equal(latest.includes('Friday, Dec. 18'), true);
  assert.equal(latest.includes('Saturday, Dec. 19'), true);
  assert.equal(shipByAnswer('What is the last day to ship a Christmas package with USPS in 2026?'), SHIP_BY_ANSWER);
  assert.equal(postageAsk('How much is a one-ounce USPS stamped letter?'), true);
  assert.equal(shipByAsk('How much is a one-ounce USPS stamped letter?'), false);
});

test('the ship-by page lists the contiguous dates and stays on the sitemap', async () => {
  const res = await onRequestGet({ request: new Request('https://zo.fyi/ship-by') } as Parameters<typeof onRequestGet>[0]);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'text/html; charset=utf-8');
  const html = await res.text();
  assert.equal(html.includes('Thursday, Dec. 17'), true);
  assert.equal(html.includes('Friday, Dec. 18'), true);
  assert.equal(html.includes('Saturday, Dec. 19'), true);
  assert.equal(html.includes('USPS Ground Advantage'), true);
  assert.equal(html.includes('First-Class Mail'), true);
  assert.equal(html.includes('Priority Mail Express'), true);
  assert.equal(html.includes(SHIP_BY_PAGE), true);
  assert.equal(html.includes('Checked December 12, 2026.'), true);
  assert.equal(html.includes('Actual delivery date may vary'), true);
  assert.equal(/UPS|FedEx/i.test(html), false);
  const routes = JSON.parse(readFileSync('public/_routes.json', 'utf8')) as { include: string[] };
  assert.equal(routes.include.includes('/ship-by'), true);
  const sitemap = readFileSync('functions/sitemap.ts', 'utf8');
  assert.equal(sitemap.includes("'/ship-by'"), true);
  const postage = readFileSync('functions/postage.ts', 'utf8');
  assert.equal(postage.includes('href="/ship-by"'), true);
});
