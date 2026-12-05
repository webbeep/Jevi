import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyVendorHint, confirmedHintLines, moneyPresent, parseHintMarkdown, type PriceHint } from '../server/priceHint.ts';
import { candidateUrls, isStalePage, vendorMoved, type StaleTarget } from '../server/staleFinder.ts';

const NOTION = `
## Current plans

| Plan | Price | Billing |
|---|---|---|
| Free | free | monthly |
| Plus | $10/mo | monthly |
| Business | $20/mo | monthly |
| Enterprise | custom pricing | monthly |

## Recent price changes

- 2026-05-15: Business 18 → 20
`;

test('a hint parses current plans and skips free and custom rows', () => {
  const plans = parseHintMarkdown(NOTION);
  assert.deepEqual(plans.map((plan) => [plan.plan, plan.amount]), [['Plus', 10], ['Business', 20]]);
});

test('a hint amount is kept only when the vendor page states it', () => {
  const plans = parseHintMarkdown(NOTION);
  const vendor = '<h2>Business</h2><p>Business $20 per member / month</p><p>Plus $12</p>';
  const lines = confirmedHintLines(vendor, plans);
  assert.match(lines, /Business — \$20/);
  assert.doesNotMatch(lines, /Plus/);
  assert.doesNotMatch(lines, /pricetrack/i);
});

test('a stated vendor rate wins when the hint disagrees', () => {
  const hint: PriceHint = { slug: 'notion', plans: [{ plan: 'Business', amount: 18, billing: 'monthly' }] };
  const stated = 'Business billed monthly $20 per member / month';
  const raw = '<p>Business $20 per member</p>';
  assert.equal(applyVendorHint(stated, raw, hint), stated);
  assert.equal(applyVendorHint('', raw, hint), '');
});

test('money matching does not treat a longer price as the old one', () => {
  assert.equal(moneyPresent('The plan is $15 per editor', 15), true);
  assert.equal(moneyPresent('The plan is $150 per editor', 15), false);
  assert.equal(moneyPresent('Now $16, was $15', 16), true);
  assert.equal(moneyPresent('or 9.99 if billed monthly', 9.99), true);
  assert.equal(moneyPresent('or 19.99 if billed monthly', 9.99), false);
});

const FIGMA: StaleTarget = {
  product: 'Figma',
  plan: 'Professional',
  oldPrice: 15,
  newPrice: 16,
  currency: 'USD',
  vendorHost: 'figma.com',
  vendorUrl: 'https://www.figma.com/pricing/',
  detectedAt: '2026-05-17',
};

test('a third-party page is stale only when the old price remains and the new price is absent', () => {
  assert.equal(isStalePage('Figma Professional is $15 per editor each month', FIGMA), true);
  assert.equal(isStalePage('Figma Professional moved from $15 to $16', FIGMA), false);
  assert.equal(isStalePage('Figma Professional is $16 per editor', FIGMA), false);
  assert.equal(isStalePage('Something else is $15', FIGMA), false);
});

test('a vendor page that still shows the old price has not moved', () => {
  assert.equal(vendorMoved('Clockify bundle US$15.99 a month', { ...FIGMA, product: 'Clockify', oldPrice: 12.99, newPrice: 15.99 }), true);
  assert.equal(vendorMoved('Clockify bundle US$12.99 or US$15.99', { ...FIGMA, product: 'Clockify', oldPrice: 12.99, newPrice: 15.99 }), false);
});

test('the vendor site and PriceTrack are not candidates', () => {
  const urls = candidateUrls([
    'https://www.figma.com/pricing/',
    'https://pricetrack.dev/products/figma',
    'https://www.awesomic.com/blog/figma-pricing',
  ], FIGMA);
  assert.deepEqual(urls, ['https://www.awesomic.com/blog/figma-pricing']);
});
