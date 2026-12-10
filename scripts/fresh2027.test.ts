import assert from 'node:assert/strict';
import { test } from 'node:test';
import { freshPageLines, freshQuote, INTERNATIONAL_NOTE } from '../shared/fresh2027.ts';
import { postageQuote } from '../shared/postage.ts';

test('2027 uses the new figure and 2026 uses the old figure', () => {
  const next = freshQuote('What is the 2027 Regulation Z exemption threshold?');
  const current = freshQuote('What is the current Regulation Z exemption threshold?');
  assert.equal(next?.hero, '$76,300');
  assert.equal(next?.kind, '2027');
  assert.match(next!.sentence, /effective January 1, 2027/);
  assert.match(next!.sentence, /\$73,400/);
  assert.match(next!.sentence, /Published November 30, 2026/);
  assert.equal(current?.hero, '$73,400');
  assert.match(current!.sentence, /changes to \$76,300 on January 1, 2027/);
  const leasing = freshQuote('What is the consumer leasing exemption starting January 1, 2027?');
  assert.equal(leasing?.hero, '$76,300');
  const hpml = freshQuote('What is the 2026 HPML appraisal exemption?');
  assert.equal(hpml?.hero, '$34,200');
});

test('assessment rates keep the unit and the year that was asked', () => {
  const citrus = freshQuote('What is the 2027 Texas orange and grapefruit assessment rate?');
  assert.equal(citrus?.hero, '$0.07');
  assert.match(citrus!.sentence, /per 7\/10-bushel carton/);
  assert.match(citrus!.sentence, /January 7, 2027/);
  assert.match(citrus!.sentence, /Published December 8, 2026/);
  const dates = freshQuote('What is the current California date assessment?');
  assert.equal(dates?.hero, '$0.05');
  assert.match(dates!.sentence, /\$0\.25 per hundredweight on January 4, 2027/);
  const onions = freshQuote('What is the onion assessment rate today?');
  assert.equal(onions?.hero, '$0.07');
  const lower = freshQuote('What is the 2027 Idaho-Eastern Oregon onion assessment?');
  assert.equal(lower?.hero, '$0.05');
});

test('the page states both figures, the published date, and the document', () => {
  const lines = freshPageLines();
  const reg = lines.find((line) => line.startsWith('Regulation Z exemption threshold:'));
  assert.match(reg!, /\$73,400/);
  assert.match(reg!, /\$76,300/);
  assert.match(reg!, /Published November 30, 2026/);
  assert.match(reg!, /2026-24346/);
  assert.match(INTERNATIONAL_NOTE, /no stored price/);
  assert.doesNotMatch(lines.join('\n'), /\$13\.85/);
  assert.equal(postageQuote('How much is a Priority Mail flat rate envelope?')?.hero, '$13.90');
});
