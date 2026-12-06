import assert from 'node:assert/strict';
import { test } from 'node:test';
import { amountAppears, crawlerName, heroLine, priceMarkdown, priceSlug, referrerClass } from '../shared/pricePage.ts';
import { monthPairs, pageFromCited, pagesFromVendor } from '../server/pricePages.ts';
import type { VendorPage } from '../server/vendorCatalog.ts';

const vendor: VendorPage = {
  id: 'slack',
  names: ['Slack'],
  url: 'https://slack.com/pricing',
  hosts: ['slack.com'],
};

test('a price page keeps a dollar the vendor page shows', async () => {
  const html = '<h2>Pro</h2><p>$8.75 per user / month. The year is $87.50.</p>';
  const pages = await pagesFromVendor(vendor, html, '2026-12-06');
  const pro = pages.find((page) => page.plan === 'Pro');
  assert.ok(pro);
  assert.equal(pro.amount, 8.75);
  assert.equal(pro.period, 'month');
  assert.equal(pro.slug, 'slack-pro');
  assert.equal(heroLine(pro), 'Slack Pro: $8.75 / month — vendor page, checked Dec 6, 2026');
});

test('a free plan does not inherit the next plan’s price', async () => {
  const html = '<h2>Free</h2><p>$10.99 per user / month</p><h2>Pro</h2><p>$8.75 per user / month</p>';
  const pages = await pagesFromVendor(vendor, html, '2026-12-06');
  assert.equal(pages.some((page) => page.plan === 'Free'), false);
  assert.equal(pages.find((page) => page.plan === 'Pro')?.amount, 8.75);
});

test('a plan name beside two monthly figures keeps the higher as monthly', () => {
  const pairs = monthPairs('Basic $29 /mo $39 /mo Grow $79 /mo Starting at $11.99/mo');
  assert.deepEqual(pairs.find((pair) => pair.plan === 'Basic'), { plan: 'Basic', amount: 39, annual: 29 });
  assert.equal(pairs.find((pair) => pair.plan === 'Grow')?.amount, 79);
  assert.equal(pairs.some((pair) => pair.plan === 'Starting'), false);
  assert.equal(monthPairs('For $12.99/mo Email $5 /mo').length, 0);
});

test('a longer number is not the same price', () => {
  assert.equal(amountAppears('The plan is $120 per month', 12), false);
  assert.equal(amountAppears('The plan is $12 per month', 12), true);
  assert.equal(amountAppears('starts at $1,299.99', 1299.99), true);
});

test('a cited price is dropped when the page does not show it', () => {
  const kept = pageFromCited('Notion Plus', '$12 / month', 'https://www.notion.com/pricing', '<p>Plus is $12 / month</p>', '2026-12-06');
  assert.equal(kept?.amount, 12);
  const dropped = pageFromCited('Notion Plus', '$12 / month', 'https://www.notion.com/pricing', '<p>Plus is $10 / month</p>', '2026-12-06');
  assert.equal(dropped, undefined);
});

test('crawler and referrer names stay short', () => {
  assert.equal(crawlerName('Mozilla/5.0 (compatible; GPTBot/1.2)'), 'gptbot');
  assert.equal(crawlerName('Mozilla/5.0 AppleWebKit Chrome'), undefined);
  assert.equal(referrerClass('https://www.google.com/search?q=secret'), 'google');
  assert.equal(referrerClass('https://chatgpt.com/c/abc'), 'chatgpt');
  assert.equal(referrerClass('https://example.com/price'), undefined);
  assert.equal(priceSlug('Slack', 'Pro'), 'slack-pro');
  assert.match(priceMarkdown({
    slug: 'slack-pro',
    product: 'Slack',
    plan: 'Pro',
    amount: 8.75,
    period: 'month',
    vendorUrl: 'https://slack.com/pricing',
    checked: '2026-12-06',
  }), /\$8\.75 \/ month/);
});
