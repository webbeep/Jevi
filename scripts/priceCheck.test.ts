import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  brandFromHost,
  canonicalJsonLd,
  canonicalLines,
  canonicalLlms,
  extractReadPrices,
  isTestDomain,
  pricingDomain,
  publicPricingUrl,
  robotsAllows,
  storedBrandLines,
  PRICE_CHECK_UA,
} from '../shared/priceCheck.ts';
import { resetPriceCheckLimit, takePriceCheckSlot } from '../server/priceCheck.ts';

const PEACOCK = `
What are the new Apple TV and Peacock bundle prices? The Apple TV and Peacock Premium bundle is now $17.99/month (up from $14.99).
The Apple TV and Peacock Premium Plus bundle is now $22.99/month (up from $19.99).
A Peacock Select monthly subscription is now $8.99/month (up from $7.99).
A Peacock Premium monthly subscription is now $12.99/month (up from $10.99).
A Peacock Premium Plus monthly subscription is now $19.99/month (up from $16.99).
A Peacock Select annual subscription is now $89.99/year (up from $79.99).
A Peacock Premium annual subscription is now $129.99/year (up from $109.99).
A Peacock Premium Plus annual subscription is now $199.99/year (up from $169.99).
`;

const DISCOVERY = `
The discovery+ plan increased by $1 to $6.99/month.
The discovery+ (Ad-Free) plan increased by $2 to $11.99/month.
`;

const MONZO = `
Monzo Plus: £5 ➡️ £6 per month
Monzo Premium: £15 ➡️ £17 per month
`;

const LOTRO = `
3-month Subscriptions
USD
$9.99
$13.99
$29.97
$41.97
6-month Subscriptions
USD
$9.99
$12.99
12-month Subscriptions
USD
$8.33
$11.99
`;

test('reads the fifteen in-force prices and no price that is off the page', () => {
  const pages = [
    { text: PEACOCK, want: [
      ['Peacock Select monthly subscription', '$8.99'],
      ['Peacock Premium monthly subscription', '$12.99'],
      ['Peacock Premium Plus monthly subscription', '$19.99'],
      ['Peacock Select annual subscription', '$89.99'],
      ['Peacock Premium annual subscription', '$129.99'],
      ['Peacock Premium Plus annual subscription', '$199.99'],
      ['The Apple TV and Peacock Premium bundle', '$17.99'],
      ['The Apple TV and Peacock Premium Plus bundle', '$22.99'],
    ] },
    { text: DISCOVERY, want: [
      ['discovery+ plan', '$6.99'],
      ['discovery+ (Ad-Free) plan', '$11.99'],
    ] },
    { text: MONZO, want: [
      ['Monzo Plus', '£6'],
      ['Monzo Premium', '£17'],
    ] },
    { text: LOTRO, want: [
      ['LOTRO 3-month USD', '$13.99'],
      ['LOTRO 6-month USD', '$12.99'],
      ['LOTRO 12-month USD', '$11.99'],
    ] },
  ];
  let count = 0;
  for (const page of pages) {
    const rows = extractReadPrices(page.text);
    for (const row of rows) {
      assert.equal(page.text.includes(row.price), true, row.price);
      if (row.earlier) assert.equal(page.text.includes(row.earlier), true, row.earlier);
      assert.equal(page.text.replace(/\s+/g, ' ').includes(row.quote), true);
    }
    for (const [plan, price] of page.want) {
      const row = rows.find((item) => item.plan === plan);
      assert.ok(row, plan);
      assert.equal(row.price, price);
      count += 1;
    }
  }
  assert.equal(count, 15);
});

test('a page with one printed price does not gain another', () => {
  const rows = extractReadPrices('A Peacock Select monthly subscription is now $8.99/month (up from $7.99).');
  assert.deepEqual(rows.map((row) => row.price), ['$8.99']);
});

test('robots.txt allows the pricing path and blocks a disallowed path', () => {
  const robots = 'User-agent: *\nDisallow: /widgets/\nDisallow: /preview/\n';
  assert.equal(robotsAllows(robots, '/help/article/price-increase', PRICE_CHECK_UA), true);
  assert.equal(robotsAllows(robots, '/widgets/x', PRICE_CHECK_UA), false);
  assert.equal(robotsAllows('User-agent: zo-price-check\nDisallow: /\n\nUser-agent: *\nAllow: /\n', '/help', PRICE_CHECK_UA), false);
  assert.equal(robotsAllows('', '/news/lotro-vip-pricing-adjustment-en', PRICE_CHECK_UA), true);
});

test('only a public https URL is accepted, and only the domain is kept', () => {
  assert.equal(publicPricingUrl('http://peacocktv.com/help'), undefined);
  assert.equal(publicPricingUrl('https://user:pass@peacocktv.com/help'), undefined);
  assert.equal(publicPricingUrl('https://127.0.0.1/price'), undefined);
  assert.equal(publicPricingUrl('https://10.0.0.8/price'), undefined);
  assert.equal(publicPricingUrl('https://localhost/price'), undefined);
  const url = publicPricingUrl('https://www.peacocktv.com/help/article/price-increase');
  assert.ok(url);
  assert.equal(pricingDomain(url), 'peacocktv.com');
  assert.equal(isTestDomain('example.com'), true);
  assert.equal(isTestDomain('peacocktv.com'), false);
});

test('the paste block matches the visible sentence', () => {
  const rows = extractReadPrices(PEACOCK).slice(0, 1);
  const lines = canonicalLines(rows, 'https://www.peacocktv.com/help/article/price-increase', '2026-12-09');
  const json = JSON.parse(canonicalJsonLd(lines)) as { mainEntity: { acceptedAnswer: { text: string } }[] };
  assert.equal(json.mainEntity[0]!.acceptedAnswer.text, lines[0]);
  assert.equal(canonicalLlms(lines), `- ${lines[0]}`);
  assert.match(lines[0]!, /Checked Dec 9, 2026\./);
});

test('a known brand uses the stored price lines', () => {
  assert.equal(brandFromHost('www.peacocktv.com'), 'Peacock');
  assert.equal(brandFromHost('help.discoveryplus.com'), 'discovery+');
  assert.equal(brandFromHost('monzo.com'), 'Monzo');
  assert.equal(brandFromHost('www.lotro.com'), 'LOTRO');
  const lines = storedBrandLines('www.peacocktv.com');
  assert.equal(lines.length, 8);
  assert.equal(lines.some((line) => line.startsWith('Apple TV and Peacock Premium')), true);
  assert.deepEqual(storedBrandLines('slack.com'), []);
});

test('the in-memory limit counts the domain and not the path', () => {
  resetPriceCheckLimit();
  const now = Date.parse('2026-12-09T18:00:00Z');
  for (let i = 0; i < 8; i++) assert.equal(takePriceCheckSlot('peacocktv.com', 'visitor', now), true);
  assert.equal(takePriceCheckSlot('peacocktv.com', 'visitor', now), false);
  assert.equal(takePriceCheckSlot('monzo.com', 'visitor', now), true);
  assert.equal(takePriceCheckSlot('peacocktv.com', 'visitor', now + 10 * 60 * 1000), true);
});
