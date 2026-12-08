import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HOLIDAY_PAGE, postageAsk, postagePageLines, postageQuote, REGULAR_PAGE } from '../shared/postage.ts';

test('a bare how much is the holiday price and names the window', () => {
  const quote = postageQuote('How much is a Priority Mail flat rate envelope?');
  assert.ok(quote);
  assert.equal(quote.kind, 'holiday');
  assert.equal(quote.heroCents, 1390);
  assert.match(quote.sentence, /retail/);
  assert.match(quote.sentence, /\$13\.90/);
  assert.match(quote.sentence, /Oct 4, 2026 – Jan 17, 2027/);
  assert.match(quote.sentence, /\$12\.90/);
  assert.equal(quote.url, HOLIDAY_PAGE);
  assert.match(quote.sentence, /The current retail price/);
});

test('regular and after January 17 use the July 12 list', () => {
  const regular = postageQuote('What is the regular price of a Priority Mail large flat rate box?');
  const after = postageQuote('What does a Priority Mail Express flat rate envelope cost after January 17?');
  assert.equal(regular?.kind, 'regular');
  assert.equal(regular?.heroCents, 3400);
  assert.equal(regular?.url, REGULAR_PAGE);
  assert.equal(after?.kind, 'regular');
  assert.equal(after?.heroCents, 3590);
});

test('stamped and metered letters stay separate, and the stamp did not change', () => {
  const both = postageQuote('What is a 1 oz stamped letter versus a metered letter?');
  assert.equal(both?.kind, 'letters');
  assert.match(both!.sentence, /stamped letter is \$0\.82/);
  assert.match(both!.sentence, /metered letter is \$0\.78/);
  const stamp = postageQuote('Did the stamp price change in October?');
  assert.equal(stamp?.kind, 'change');
  assert.equal(stamp?.plan, 'unchanged');
  assert.match(stamp!.sentence, /^No\./);
  assert.match(stamp!.sentence, /\$0\.82/);
  assert.doesNotMatch(stamp!.sentence, /\$0\.78/);
});

test('an N-piece total and the holiday difference are labeled computed', () => {
  const total = postageQuote('How much do 10 one-ounce stamps cost?');
  assert.equal(postageAsk('How much do 10 one-ounce stamps cost?'), true);
  assert.equal(total?.kind, 'total');
  assert.equal(total?.heroCents, 820);
  assert.equal(total?.hero, '$8.20');
  const padded = postageQuote('How much is a Priority Mail padded flat rate envelope?');
  assert.equal(padded?.hero, '$15.00');
  assert.match(total!.sentence, /^Computed: 10 × \$0\.82 = \$8\.20/);
  const envelopes = postageQuote('What is the total for 4 Priority Mail flat rate envelopes at the holiday price?');
  assert.equal(envelopes?.kind, 'total');
  assert.equal(envelopes?.hero, '$55.60');
  const boxes = postageQuote('How much do 3 large Priority Mail flat rate boxes cost at the current holiday price?');
  assert.equal(boxes?.hero, '$108.30');
  const gap = postageQuote('What is the holiday difference for a Priority Mail large flat rate box?');
  assert.equal(gap?.kind, 'diff');
  assert.equal(gap?.heroCents, 210);
  assert.match(gap!.sentence, /^Computed: \$36\.10 − \$34\.00 = \$2\.10/);
  const ground = postageQuote('How much more is Ground Advantage 4 oz zone 1 than the regular price?');
  assert.equal(ground?.heroCents, 50);
});

test('commercial and zone cells stay on the cell that was read', () => {
  const lines = postagePageLines();
  const fre = lines.find((line) => line.startsWith('Priority Mail Flat Rate Envelope:'));
  assert.match(fre!, /retail holiday price \(Oct 4, 2026 – Jan 17, 2027\) is \$13\.90/);
  assert.match(fre!, /retail regular price \(July 12, 2026 list\) is \$12\.90/);
  assert.match(fre!, /commercial holiday price is \$11\.97/);
  assert.match(fre!, /commercial regular price is \$11\.12/);
  assert.match(fre!, new RegExp(HOLIDAY_PAGE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(fre!, new RegExp(REGULAR_PAGE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  const letter = lines.find((line) => line.startsWith('1 oz stamped letter:'));
  assert.match(letter!, /\$0\.82/);
  assert.match(letter!, /same retail price/);
  assert.doesNotMatch(letter!, /commercial holiday/);
  const commercial = postageQuote('What is the commercial price of a Priority Mail flat rate envelope?');
  assert.equal(commercial?.hero, '$11.97');
  assert.match(commercial!.sentence, /commercial holiday price/);
  assert.doesNotMatch(commercial!.sentence, /current retail price is \$11\.97/);
  const zone5 = postageQuote('How much is Ground Advantage 4 oz zone 5?');
  assert.equal(zone5?.hero, '$9.35');
  assert.match(zone5!.sentence, /Zone 5/);
  const zone1 = postageQuote('How much is Ground Advantage 4 oz zone 1?');
  assert.equal(zone1?.hero, '$8.40');
  const cheaper = postageQuote('How much cheaper is Click-N-Ship than the post office for a Priority Mail flat rate envelope?');
  assert.equal(cheaper?.kind, 'role');
  assert.equal(cheaper?.hero, '$1.93');
  assert.match(cheaper!.sentence, /^Computed: retail \$13\.90 − commercial \$11\.97 = \$1\.93/);
  const regularZone = postageQuote('What is the regular Ground Advantage 4 oz zone 8 price after January 17?');
  assert.equal(regularZone?.hero, '$9.45');
  const pound = postageQuote('How much is Priority Mail 1 lb zone 5?');
  assert.equal(pound?.hero, '$14.05');
  const missing = postageQuote('How much is Priority Mail 2 lb zone 8?');
  assert.equal(missing, undefined);
  const express = postageQuote('What is the commercial price of a Priority Mail Express flat rate envelope?');
  assert.equal(express?.hero, '$33.46');
});
