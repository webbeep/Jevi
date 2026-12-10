import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { landingPath } from '../server/pricePages.ts';
import { retailAsk, retailDealsFor, retailSalesMarkdown, retailSalesRss, unquotedRetailFigures } from '../shared/retailDeals.ts';

test('every retail sale figure is in the retailer quote', () => {
  assert.deepEqual(unquotedRetailFigures(), []);
});

test('the sale feed states the Nintendo price and the Leesa window', () => {
  const markdown = retailSalesMarkdown();
  const rss = retailSalesRss('https://zo.fyi');
  for (const body of [markdown, rss]) {
    assert.equal(body.includes('$499.99'), true);
    assert.equal(body.includes('Offer valid 12/08/26 8:00 AM ET – 12/15/26 8:00 AM ET'), true);
    assert.equal(body.includes('affiliate'), false);
  }
  assert.equal(rss.includes('<item>'), true);
  assert.equal(rss.split('<item>').length - 1, 2);
});

test('a plain annual price stays off the retail sale list', () => {
  assert.equal(retailAsk('What is the Slack Pro price per user per month when paying annually?'), false);
  assert.equal(retailAsk('What is the suggested retail price?'), false);
});

test('the retail deal questions each match the card that states the figure', () => {
  const rows = JSON.parse(readFileSync('bench/browser/h2h-retail-deals.json', 'utf8')) as {
    id: string;
    question: string;
    figure: string;
    gold_url: string;
    gold_answer: string;
    as_of: string;
  }[];
  assert.equal(rows.length, 20);
  const seen = new Set<string>();
  for (const row of rows) {
    assert.equal(seen.has(row.question), false);
    seen.add(row.question);
    assert.equal(row.as_of, '2026-12-10');
    const cards = retailDealsFor(row.question);
    assert.equal(cards.length, 1, row.id);
    const card = cards[0]!;
    assert.equal(card.url, row.gold_url);
    assert.equal(card.detail.includes(row.figure), true, row.id);
    assert.equal(card.detail, row.gold_answer);
    const priced = /[$%]/.test(row.figure);
    if (priced) assert.equal(card.quote.toLowerCase().includes(row.figure.toLowerCase()), true, row.id);
  }
});

test('a question path is stored without the question', () => {
  assert.equal(landingPath('/q/how-much-is-slack'), '/q');
  assert.equal(landingPath('/deals'), '/deals');
  assert.equal(landingPath('/promos'), '/promos');
  assert.equal(landingPath('/api/v1/answer'), '/api');
  assert.equal(landingPath('/rules.md'), '/rules');
  assert.equal(landingPath('/price-check'), undefined);
});
