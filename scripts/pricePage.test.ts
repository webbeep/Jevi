import assert from 'node:assert/strict';
import { test } from 'node:test';
import { amountAppears, crawlerName, heroLine, junkSlug, priceKey, priceMarkdown, priceSlug, referrerClass, settlePrices } from '../shared/pricePage.ts';
import { disagreements } from '../server/compareEdge.ts';
import { monthPairs, pageFromCited, pagesFromVendor, regularMonthly, seatPrices } from '../server/pricePages.ts';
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

test('a ten-seat total is not the per-seat price', async () => {
  const monday: VendorPage = { id: 'monday', names: ['Monday'], url: 'https://monday.com/pricing', hosts: ['monday.com'] };
  const html = 'Standard billed annually $120. Standard $12 seat / month Total of $120. Pro $19 seat / month Total of $190.';
  assert.deepEqual(seatPrices(html).map((row) => row.amount), [12, 19]);
  const pages = await pagesFromVendor(monday, html, '2026-12-06');
  assert.equal(pages.some((page) => page.amount === 120 || page.amount === 190), false);
  assert.equal(pages.find((page) => page.slug === 'monday-standard')?.amount, 12);
});

test('regular price is the monthly rate', () => {
  const pairs = regularMonthly('Core $9 Regular price $12 user / mo Business Most Popular $17 Regular price $25 user / mo');
  assert.deepEqual(pairs.find((pair) => pair.plan === 'Core'), { plan: 'Core', amount: 12, annual: 9 });
  assert.deepEqual(pairs.find((pair) => pair.plan === 'Business'), { plan: 'Business', amount: 25, annual: 17 });
});

test('a longer number is not the same price', () => {
  assert.equal(amountAppears('The plan is $120 per month', 12), false);
  assert.equal(amountAppears('The plan is $12 per month', 12), true);
  assert.equal(amountAppears('starts at $1,299.99', 1299.99), true);
});

test('a question title is not a price page', () => {
  assert.equal(pageFromCited('Best Way to Ship a Car', '$12', 'https://example.com/ship', '<p>$12 / month</p>', '2026-12-06'), undefined);
  assert.equal(pageFromCited('Asana Starter monthly price', '$10.99 / month', 'https://asana.com/pricing', '<p>billed annually $10.99</p>', '2026-12-06'), undefined);
  assert.equal(junkSlug('figma-professional-price-monthly'), true);
  assert.equal(junkSlug('galaxy-s25-ultra-256gb-deals'), true);
  assert.equal(junkSlug('linear-vs-jira-for-10-people'), true);
  assert.equal(junkSlug('asana-starter'), false);
  assert.equal(junkSlug('asana-starter-annual'), false);
});

test('an annual figure is not a second monthly page', async () => {
  const figma: VendorPage = { id: 'figma', names: ['Figma'], url: 'https://www.figma.com/pricing/', hosts: ['figma.com'] };
  const pages = await pagesFromVendor(figma, '<p>Professional $16 /mo</p>', '2026-12-06');
  assert.equal(pages.find((page) => page.slug === 'figma-professional'), undefined);
  assert.equal(pages.find((page) => page.slug === 'figma-professional-annual')?.amount, 16);
});

test('two dollars for one plan and period are both dropped', () => {
  const shared = { product: 'Asana', plan: 'Starter', period: 'month' as const, vendorUrl: 'https://asana.com/pricing', checked: '2026-12-06' };
  const settled = settlePrices([
    { ...shared, slug: 'asana-starter', amount: 13.49 },
    { ...shared, slug: 'asana-starter-monthly', amount: 10.99 },
  ]);
  assert.equal(settled.length, 0);
  assert.equal(priceKey({ ...shared, slug: 'asana-starter' }), priceKey({ ...shared, slug: 'asana-starter-monthly' }));
});

test('ComparEdge disagreement is the annual figure labeled monthly', () => {
  const rows = disagreements('figma', [{ slug: 'figma-professional', amount: 16 }], [
    { name: 'Professional', monthly: 20, annual: 16 },
  ]);
  assert.equal(rows.some((row) => row.period === 'month' && row.ours === 16 && row.theirs === 20), true);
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

test('a Spotify trial is not the plan price', async () => {
  const spotify: VendorPage = {
    id: 'spotify',
    names: ['Spotify'],
    url: 'https://www.spotify.com/us/premium/',
    hosts: ['spotify.com'],
  };
  const html = 'Try 3 months of Premium Individual for $0 $12.99 / month after. $0 for 3 months, then $12.99 per month after. Offer ends December 31, 2026. Premium Student $0 for 1 month $6.99 / month after. $0 for 1 month, then $6.99 per month after. Premium Duo $18.99 / month. Premium Family $21.99 / month. Menu $0. USA $0. View all $0. Cancel $12.99.';
  const pages = await pagesFromVendor(spotify, html, '2026-12-12');
  assert.equal(pages.some((page) => page.amount === 0), false);
  assert.equal(pages.find((page) => page.slug === 'spotify-premium-individual')?.amount, 12.99);
  assert.equal(pages.find((page) => page.slug === 'spotify-premium-student')?.amount, 6.99);
  for (const slug of ['spotify-menu', 'spotify-usa', 'spotify-view', 'spotify-view-all', 'spotify-cancel']) {
    assert.equal(pages.some((page) => page.slug === slug), false, slug);
  }
});
