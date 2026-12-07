import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHECK_HEADLINE, checkPageHtml } from '../shared/checkPage.ts';
import { basisLines, billingViews, ownHost, plansChangedOn, type PricePage } from '../shared/pricePage.ts';
import { priceReply } from '../server/priceAnswer.ts';
import { basisFromPage, pageFromCited } from '../server/pricePages.ts';
import { cleanCheckProduct } from '../server/checkStore.ts';

test('monthly and yearly stay separate fields', () => {
  const pages: PricePage[] = [
    { slug: 'beehiiv-lite', product: 'beehiiv', plan: 'Lite', amount: 59, period: 'month', vendorUrl: 'https://www.beehiiv.com/pricing.md', checked: '2026-12-07', changed: '2026-10-01' },
    { slug: 'beehiiv-lite-annual', product: 'beehiiv', plan: 'Lite annual', amount: 49, period: 'month', vendorUrl: 'https://www.beehiiv.com/pricing.md', checked: '2026-12-07', changed: '2026-10-01' },
  ];
  const view = billingViews(pages)[0]!;
  assert.deepEqual(basisLines(view), ['billed monthly $59', 'billed yearly $49/mo', 'plans changed Oct 1, 2026']);
});

test('a change date has to be on the vendor page and inside 90 days', () => {
  const now = new Date('2026-12-07T00:00:00Z');
  assert.equal(plansChangedOn('New pricing takes effect October 1, 2026 for new customers.', now), '2026-10-01');
  assert.equal(plansChangedOn('The blog was updated October 1, 2026.', now), undefined);
  assert.equal(plansChangedOn('New pricing took effect January 1, 2024.', now), undefined);
});

test('a cited price from another host is refused', () => {
  const html = '<p>billed monthly $49</p>';
  assert.equal(pageFromCited('beehiiv Scale', '$49', 'https://newsletterpricing.com/beehiiv', html, '2026-12-07'), undefined);
  assert.equal(ownHost('https://www.beehiiv.com/pricing.md', ['beehiiv.com']), true);
  assert.equal(ownHost('https://g2.com/products/beehiiv', ['beehiiv.com']), false);
});

test('trap pages keep the basis the vendor states', () => {
  const bee = basisFromPage('| **Lite** | Grow. | **$49/mo** billed annually at Up to 1,000 (or **$59/mo** monthly) |');
  assert.equal(bee.find((row) => row.plan === 'Lite')?.monthly, 59);
  assert.equal(bee.find((row) => row.plan === 'Lite')?.yearly, 49);
  assert.equal(bee.some((row) => row.plan === 'Scale'), false);
  const turso = basisFromPage('<div aria-checked="true" tabindex="0">Yearly</div><h3>Developer</h3><p>$4.99/month</p><h3>Scaler</h3><p>$24.92/month</p>');
  assert.equal(turso.find((row) => row.plan === 'Developer')?.yearly, 4.99);
  assert.equal(turso.find((row) => row.plan === 'Developer')?.monthly, undefined);
  const kit = basisFromPage('Creator Pro Starting price (up to 1,000 subscribers) $39 / month $79 / month Annual billing 2 months free');
  assert.equal(kit.find((row) => row.plan === 'Creator')?.monthly, 39);
  assert.equal(kit.find((row) => row.plan === 'Creator')?.yearly, undefined);
  assert.equal(kit.find((row) => row.plan === 'Pro')?.monthly, 79);
});

test('a tier table keeps monthly and yearly per month apart', () => {
  const table = [
    '| Subscriber bucket | Lite — monthly | Lite — annual (total) | Lite — annual (≈/mo) |',
    '| --- | --- | --- | --- |',
    '| Up to 1,000 | $59 | $588 | $49 |',
    '| Up to 10,000 | $139 | $1,428 | $119 |',
  ].join('\n');
  const rows = basisFromPage(table);
  const start = rows.find((row) => row.plan.includes('1,000') && !row.plan.includes('10,000'));
  const ten = rows.find((row) => row.plan.includes('10,000'));
  assert.equal(start?.monthly, 59);
  assert.equal(start?.yearly, 49);
  assert.equal(ten?.monthly, 139);
  assert.equal(ten?.yearly, 119);
  assert.equal(rows.some((row) => row.monthly === 588 || row.yearly === 588), false);
});

test('a retired plan gets no dollar, and a yearly toggle is not called monthly', () => {
  const pages = [
    { slug: 'beehiiv-lite', product: 'beehiiv', plan: 'Lite', amount: 59, period: 'month' as const, vendorUrl: 'https://www.beehiiv.com/pricing.md', checked: '2026-12-07', changed: '2026-10-01' },
    { slug: 'beehiiv-lite-annual', product: 'beehiiv', plan: 'Lite annual', amount: 49, period: 'month' as const, vendorUrl: 'https://www.beehiiv.com/pricing.md', checked: '2026-12-07', changed: '2026-10-01' },
    { slug: 'turso-developer-annual', product: 'Turso', plan: 'Developer annual', amount: 4.99, period: 'month' as const, vendorUrl: 'https://turso.tech/pricing', checked: '2026-12-07' },
  ];
  const scale = priceReply('What is the beehiiv Scale plan price per month?', pages);
  assert.equal(scale?.missing?.includes('Scale'), true);
  assert.equal(scale?.hero, undefined);
  const lite = priceReply('What is the beehiiv Lite price per month for up to 1,000 subscribers when billed monthly?', pages);
  assert.equal(lite?.hero, '$59');
  assert.equal(lite?.caption.includes('billed yearly $49/mo'), true);
  assert.equal(lite?.caption.includes('plans changed Oct 1, 2026'), true);
  const yearly = priceReply('What is the Turso Developer price per month on yearly billing?', pages);
  assert.equal(yearly?.hero, '$4.99');
  assert.equal(yearly?.caption.includes('billed monthly'), false);
  const addon = basisFromPage('Start for free Includes 1 user +$20/mo per extra user Free for hobby sites');
  assert.equal(addon.find((row) => row.plan === 'Extra user')?.monthly, 20);
  const extra = priceReply('How much does an extra user cost on Simple Analytics?', [
    { slug: 'simple-analytics-extra-user', product: 'Simple Analytics', plan: 'Extra user', amount: 20, period: 'month', vendorUrl: 'https://www.simpleanalytics.com/pricing', checked: '2026-12-07' },
  ]);
  assert.equal(extra?.hero, '$20');
  assert.equal(extra?.plan, 'Extra user');
  const simple = priceReply('What is the Simple Analytics Simple plan price?', [
    { slug: 'simple-analytics-self-serve', product: 'Simple Analytics', plan: 'Self-serve', amount: 20, period: 'month', vendorUrl: 'https://www.simpleanalytics.com/pricing', checked: '2026-12-07' },
  ]);
  assert.equal(simple?.hero, undefined);
  assert.equal(simple?.missing?.includes('Simple'), true);
});

test('the check page names the question and does not send mail', () => {
  const html = checkPageHtml([
    { slug: 'beehiiv-lite', product: 'beehiiv', plan: 'Lite', amount: 59, period: 'month', vendorUrl: 'https://www.beehiiv.com/pricing.md', checked: '2026-12-07' },
  ], false);
  assert.equal(html.includes(CHECK_HEADLINE), true);
  assert.equal(html.includes('name="product"'), true);
  assert.equal(html.includes('mailto:'), false);
  assert.equal(html.includes('billed monthly $59'), true);
  assert.equal(cleanCheckProduct('  '), undefined);
  assert.equal(cleanCheckProduct('beehiiv'), 'beehiiv');
});
