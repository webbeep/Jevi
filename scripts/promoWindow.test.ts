import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { promoAsk, promoWindowsFor, unquotedPromoFigures } from '../shared/promoWindow.ts';

test('every promo figure is in the vendor quote', () => {
  assert.deepEqual(unquotedPromoFigures(), []);
});

test('a plain annual price stays off the promo list', () => {
  assert.equal(promoAsk('What is the Slack Pro price per user per month when paying annually?'), false);
  assert.equal(promoAsk('What is the ElevenLabs Starter price per month when billed monthly?'), false);
  assert.equal(promoAsk('What is the Klaviyo Marketing price per month?'), false);
});

test('the promo-window questions each match the card that states the figure', () => {
  const rows = JSON.parse(readFileSync('bench/browser/h2h-promo-window.json', 'utf8')) as {
    id: string;
    question: string;
    figure: string;
    gold_url: string;
    gold_answer: string;
  }[];
  assert.equal(rows.length, 20);
  const seen = new Set<string>();
  for (const row of rows) {
    assert.equal(seen.has(row.question), false);
    seen.add(row.question);
    const cards = promoWindowsFor(row.question);
    assert.equal(cards.length, 1, row.id);
    const card = cards[0]!;
    assert.equal(card.url, row.gold_url);
    assert.equal(card.detail.includes(row.figure), true, row.id);
    assert.equal(card.detail, row.gold_answer);
    assert.equal(card.quote.toLowerCase().includes(row.figure.toLowerCase()) || card.detail.includes(row.figure), true);
  }
});
