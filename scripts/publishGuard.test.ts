import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blankPriceSentence, canPublishText, filledPriceCopy, keptPriceText, priceSentenceIncomplete } from '../shared/blankPrice.ts';
import { applySource, preferStoredPrice, priceReply, type PriceReply } from '../server/priceAnswer.ts';
import type { PricePage } from '../shared/pricePage.ts';

const monday = 'Monday Basic costs $9/seat/month billed monthly, checked Dec 8, 2026';
const stripped = 'Monday Basic costs /seat/month billed monthly, checked';

test('a stream that drops the stored amount fails the smoke check', () => {
  const monday = 'Monday Basic costs /seat/month billed monthly, checked [1]';
  const notion = 'Notion Plus costs /month billed yearly, checked [1]';
  const dropbox = 'Dropbox Plus costs /month billed monthly, the earlier offer ended December 8, checked [1]';
  const acuity = 'Acuity Scheduling Standard costs billed monthly, /month billed yearly, checked';
  const turso = 'Turso Developer costs /month billed yearly, checked [1]';
  for (const text of [monday, notion, dropbox, acuity, turso]) {
    assert.equal(priceSentenceIncomplete(text), true, text);
  }
  assert.equal(priceSentenceIncomplete('Monday Basic costs $9/seat/month billed monthly, checked Dec 8, 2026'), false);
  assert.equal(priceSentenceIncomplete('Notion Plus costs $10/month billed yearly, checked Dec 8, 2026'), false);
  assert.equal(priceSentenceIncomplete('Dropbox Plus costs $9.99/month billed monthly, the earlier offer ended December 8, checked Dec 11, 2026'), false);
});

test('a blank amount fails the publish guard', () => {
  assert.equal(blankPriceSentence(stripped), true);
  assert.equal(blankPriceSentence('Dropbox Plus costs /month billed monthly, the earlier offer ended December 8, checked'), true);
  assert.equal(blankPriceSentence('the first month is, then the yearly total is,'), true);
  assert.equal(blankPriceSentence(monday), false);
  assert.equal(canPublishText(stripped, monday), false);
  assert.equal(canPublishText(monday, monday), true);
});

test('grounding an empty page keeps the stored dollar and checked date', () => {
  assert.equal(keptPriceText(monday, stripped), monday);
  const reply: PriceReply = {
    product: 'Monday',
    plan: 'Basic',
    hero: '$9/seat',
    caption: monday,
    url: 'https://monday.com/pricing',
    source: 'monday.com',
  };
  const shown = applySource(reply, '');
  assert.equal(shown.caption, monday);
  assert.equal(shown.hero, '$9/seat');
  const already = applySource({ ...reply, caption: stripped, hero: undefined }, '');
  assert.equal(already.caption, 'The price is not stored.');
  assert.equal(already.hero, undefined);
});

test('a stripped page is filled from the stored sentence and keeps its cite', () => {
  const body = `${stripped} [1]\nasana.com`;
  const description = `${stripped} [1] asana.com`;
  const filled = filledPriceCopy(body, description, monday);
  assert.equal(filled?.body, `${monday} [1]\nasana.com`);
  assert.equal(filled?.description, `${monday} [1] asana.com`);
  assert.equal(blankPriceSentence(filled?.body ?? ''), false);
  assert.equal(filledPriceCopy(monday, monday, monday), undefined);
  const missing = filledPriceCopy(body, description, undefined);
  assert.equal(missing?.body.startsWith('The price is not stored.'), true);
  const stacked = filledPriceCopy('$30\nStandard, billed monthly\nDocuSign Standard costs billed monthly, checked\nDocuSign Standard costs billed monthly, checked', 'DocuSign Standard costs billed monthly, checked', 'DocuSign Standard costs $30/month billed monthly, checked Dec 11, 2026');
  assert.equal(stacked?.body, '$30\nStandard, billed monthly\nDocuSign Standard costs $30/month billed monthly, checked Dec 11, 2026');
  assert.equal(blankPriceSentence(stacked?.body ?? ''), false);
  assert.match(stacked?.description ?? '', /\$30/);
});

test('beehiiv Lite and Pro use the stored tier, and Pro is not the Free plan', () => {
  const pages: PricePage[] = [
    { slug: 'beehiiv-free', product: 'beehiiv', plan: 'Free', amount: 0, period: 'month', vendorUrl: 'https://www.beehiiv.com/pricing', checked: '2026-12-11' },
    { slug: 'beehiiv-lite-1000', product: 'beehiiv', plan: 'Lite, Up to 1,000', amount: 59, period: 'month', vendorUrl: 'https://www.beehiiv.com/pricing', checked: '2026-12-10' },
    { slug: 'beehiiv-lite-1000-annual', product: 'beehiiv', plan: 'Lite, Up to 1,000 annual', amount: 49, period: 'month', vendorUrl: 'https://www.beehiiv.com/pricing', checked: '2026-12-10' },
    { slug: 'beehiiv-pro-1000', product: 'beehiiv', plan: 'Pro, Up to 1,000', amount: 109, period: 'month', vendorUrl: 'https://www.beehiiv.com/pricing', checked: '2026-12-10' },
    { slug: 'beehiiv-pro-1000-annual', product: 'beehiiv', plan: 'Pro, Up to 1,000 annual', amount: 95, period: 'month', vendorUrl: 'https://www.beehiiv.com/pricing', checked: '2026-12-10' },
  ];
  const liteQ = 'What is the beehiiv Lite price per month for up to 1,000 subscribers when billed monthly?';
  const proQ = 'What is the beehiiv Pro price per month for up to 1,000 subscribers when billed monthly?';
  const lite = priceReply(liteQ, pages);
  const pro = priceReply(proQ, pages);
  assert.equal(lite?.hero, '$59');
  assert.match(lite?.caption ?? '', /\$59\/month billed monthly/);
  assert.match(lite?.caption ?? '', /\$49\/month billed yearly/);
  assert.match(lite?.caption ?? '', /Dec 10, 2026/);
  assert.equal(pro?.hero, '$109');
  assert.match(pro?.caption ?? '', /\$109\/month billed monthly/);
  assert.match(pro?.caption ?? '', /\$95\/month billed yearly/);
  assert.doesNotMatch(pro?.caption ?? '', /\$0/);
  assert.doesNotMatch(pro?.plan ?? '', /free/i);
  const free: PriceReply = { product: 'beehiiv', plan: 'Free', hero: '$0', caption: 'Free — $0 — The essentials to get started.', url: pages[0]!.vendorUrl, source: 'beehiiv.com' };
  assert.equal(preferStoredPrice(proQ, pro, free)?.hero, '$109');
});

test('Dropbox Plus keeps the current price and the ended offer', () => {
  const pages: PricePage[] = [
    { slug: 'dropbox-plus', product: 'Dropbox', plan: 'Plus', amount: 9.99, period: 'month', vendorUrl: 'https://www.dropbox.com/plans', checked: '2026-12-11', extra: ['The earlier offer ended December 8.'] },
  ];
  const reply = priceReply('What is the Dropbox Plus price per month?', pages);
  assert.match(reply?.caption ?? '', /\$9\.99\/month billed monthly/);
  assert.match(reply?.caption ?? '', /ended December 8/);
  assert.match(reply?.caption ?? '', /Dec 11, 2026/);
  const shown = applySource(reply!, '');
  assert.equal(shown.caption, reply?.caption);
});
