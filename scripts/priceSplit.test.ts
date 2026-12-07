import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { VendorPage } from '../server/vendorCatalog.ts';
import { priceReply } from '../server/priceAnswer.ts';
import { pagesFromVendor } from '../server/pricePages.ts';
import { creditPromos, hubspotPages, isFeeAmount, surferSplits, yearlyRegulars } from '../server/priceSplit.ts';
import { billingViews, isSplitView, planSentence, priceJsonLd, priceOffers, priceValidThrough } from '../shared/pricePage.ts';

const surfer: VendorPage = { id: 'surfer', names: ['Surfer'], url: 'https://surfer.ai/pricing/', hosts: ['surfer.ai'] };
const clickup: VendorPage = { id: 'clickup', names: ['ClickUp'], url: 'https://clickup.com/pricing', hosts: ['clickup.com'] };
const learn: VendorPage = { id: 'learnworlds', names: ['LearnWorlds'], url: 'https://www.learnworlds.com/pricing/', hosts: ['learnworlds.com'] };
const dropbox: VendorPage = { id: 'dropbox', names: ['Dropbox'], url: 'https://www.dropbox.com/plans', hosts: ['dropbox.com'] };

test('a first-year price and a cyber week price stay beside the regular price', async () => {
  const html = [
    'AI Search Analytics Regular price $95 /mo Cyber Week price $66.42 82 USD per month first year Billed yearly',
    'Standard Regular price $119 /mo Cyber Week price $83.16 99 USD per month first year Billed yearly',
    'Pro Regular price $219 /mo Cyber Week price $152.88 182 USD per month first year Billed yearly',
    'Peace of Mind Regular price $359 /mo Cyber Week price $251.16 299 USD per month first year Billed yearly',
  ].join(' ');
  assert.equal(surferSplits(html).length, 4);
  const pages = await pagesFromVendor(surfer, html, '2026-12-07');
  const sentence = planSentence(billingViews(pages).find((view) => view.plan === 'Standard')!);
  assert.match(sentence, /\$119\/month billed yearly/);
  assert.match(sentence, /first year is \$99\/month/);
  assert.match(sentence, /Cyber Week is \$83\.16\/month/);
  assert.match(sentence, /checked Dec 7, 2026/);
  assert.equal(pages.some((page) => page.plan === 'Standard annual' && page.amount === 99), false);
});

test('a billed-yearly regular price is not labeled monthly', async () => {
  const html = 'Core $ 9 Regular price $ 12 user / mo · billed yearly Business Most Popular $ 17 Regular price $ 25 user / mo · billed yearly MAX controls. $ 100 Regular price $ 120 user / mo · billed yearly';
  assert.deepEqual(yearlyRegulars(html).map((row) => [row.plan, row.charged, row.regular]), [['Core', 9, 12], ['Business', 17, 25], ['Max', 100, 120]]);
  const pages = await pagesFromVendor(clickup, html, '2026-12-07');
  const sentence = planSentence(billingViews(pages).find((view) => view.plan === 'Core')!);
  assert.match(sentence, /\$9\/user\/month billed yearly/);
  assert.match(sentence, /regular price is \$12\/user\/month billed yearly/);
  assert.doesNotMatch(sentence, /billed monthly/);
});

test('a credit promo keeps the base amount and the end date', async () => {
  const html = 'STARTER 44 /month, billed annually 49 /month 300 3,000 AI credits /month 10x until Dec 31 PRO TRAINER 79 /month, billed annually 99 /month 500 5,000 AI credits /month 10x until Dec 31 LEARNING CENTER 249 /month, billed annually 299 /month 1,000 10,000 AI credits /month 10x until Dec 31 Enjoy 10x – Till Dec 2026';
  assert.equal(creditPromos(html).length, 3);
  const pages = await pagesFromVendor(learn, html, '2026-12-07');
  const sentence = planSentence(billingViews(pages).find((view) => view.plan === 'Starter')!);
  assert.match(sentence, /\$49\/month billed monthly/);
  assert.match(sentence, /\$44\/month billed yearly/);
  assert.match(sentence, /300 per month, and 3,000 per month until Dec 31, 2026/);
});

test('a struck price stays next to the current price', async () => {
  const html = `Plus <s data-testid="strikethrough_price_test_id">$9.99</s><span data-testid="price_test_id">$7.99 / month</span>
    Standard <s data-testid="strikethrough_price_test_id">$15</s><span data-testid="price_test_id">$12 / user / month</span>
    Advanced <s data-testid="strikethrough_price_test_id">$24</s><span data-testid="price_test_id">$19.20 / user / month</span>
    Get 3 free months when you purchase an annual plan. Offer ends December 8.`;
  const pages = await pagesFromVendor(dropbox, html, '2026-12-07');
  const sentence = planSentence(billingViews(pages).find((view) => view.plan === 'Plus')!);
  assert.match(sentence, /\$7\.99\/month billed monthly/);
  assert.match(sentence, /struck-through price is \$9\.99\/month/);
  assert.match(sentence, /3 free months/);
  assert.match(sentence, /December 8/);
});

test('the longer plan name is the one the question named', () => {
  const pages = [
    { slug: 'hubspot-professional', product: 'HubSpot', plan: 'Professional', amount: 100, period: 'month' as const, vendorUrl: 'https://www.hubspot.com/pricing/sales', checked: '2026-12-07', each: 'seat' },
    { slug: 'hubspot-revenue-hub-professional-annual', product: 'HubSpot', plan: 'Revenue Hub Professional annual', amount: 57, period: 'month' as const, vendorUrl: 'https://www.hubspot.com/pricing/sales', checked: '2026-12-07', each: 'seat', extra: ['The page lists a previous price of $95/seat/month.'] },
  ];
  const reply = priceReply('What is the HubSpot Revenue Hub Professional price per seat per month when billed yearly?', pages);
  assert.equal(reply?.plan, 'Revenue Hub Professional');
  assert.equal(reply?.hero, '$57/seat');
});

test('an early termination fee is not the plan price', () => {
  const html = 'Starting at $ 320 /mo (Billed at $ 3,195 /year). A $299 early termination fee applies. Professional onboarding for a fee of $1,500.';
  assert.equal(isFeeAmount(html, 299), true);
  assert.equal(isFeeAmount(html, 1500), true);
  assert.equal(isFeeAmount(html, 320), false);
});

test('HubSpot states the seat price and the list price, and not the onboarding fee', () => {
  const pages = hubspotPages({
    pricing: {
      'crm-suite-starter-bundle': {
        purchaseOptions: {
          MONTHLY: { monthlyPrice: '10.00', listPrice: { monthlyPrice: '20.00' } },
          ANNUAL: { monthlyPrice: '7.00', listPrice: { monthlyPrice: '20.00' } },
        },
      },
      'sales-hub-professional': {
        purchaseOptions: {
          MONTHLY: { monthlyPrice: '100.00', listPrice: { monthlyPrice: '100.00' } },
          ANNUAL: { monthlyPrice: '90.00', listPrice: { monthlyPrice: '100.00' } },
        },
        requiredOnboarding: { fee: 1500 },
      },
    },
    banners: [{ description: 'Buy Sales Hub, get Revenue Hub Professional for $57/mo/seat (was $95/mo/seat) or Enterprise for $98/mo/seat (was $140/mo/seat) when billed annually. New Sales Hub and Revenue Hub customers only.' }],
  }, 'https://www.hubspot.com/pricing/sales', '2026-12-07');
  const starter = planSentence(billingViews(pages).find((view) => view.plan === 'Starter')!);
  assert.match(starter, /\$10\/seat\/month billed monthly/);
  assert.match(starter, /\$7\/seat\/month billed yearly/);
  assert.match(starter, /list price is \$20\/seat\/month/);
  assert.equal(pages.some((page) => page.amount === 1500), false);
  assert.equal(pages.some((page) => page.slug === 'hubspot-starter'), true);
  const revenue = planSentence(billingViews(pages).find((view) => view.plan === 'Revenue Hub Professional')!);
  assert.match(revenue, /\$57\/seat\/month billed yearly/);
  assert.match(revenue, /previous price of \$95\/seat\/month/);
});

test('the schema and the sentence name the same figures, and a fee is not an offer', () => {
  const surfer = billingViews([{
    slug: 'surfer-standard-annual', product: 'Surfer', plan: 'Standard annual', amount: 119, period: 'month',
    vendorUrl: 'https://surfer.ai/pricing/', checked: '2026-12-07',
    extra: ['The first year is $99/month.', 'Cyber Week is $83.16/month.'],
  }])[0]!;
  const sentence = planSentence(surfer);
  const schema = JSON.parse(priceJsonLd(surfer)) as { '@graph': { '@type': string; offers?: { price: string; validThrough?: string }[]; mainEntity?: { acceptedAnswer: { text: string } }[] }[] };
  const faq = schema['@graph'].find((node) => node['@type'] === 'FAQPage');
  assert.equal(faq?.mainEntity?.[0]?.acceptedAnswer.text, sentence);
  const prices = schema['@graph'].find((node) => node['@type'] === 'Product')?.offers?.map((offer) => offer.price).sort();
  assert.deepEqual(prices, ['119', '83.16', '99'].sort());
  assert.equal(schema['@graph'].find((node) => node['@type'] === 'Product')?.offers?.some((offer) => offer.validThrough), false);
  assert.equal(priceValidThrough(['The offer ends December 8.']), undefined);
  assert.equal(priceValidThrough(['The offer ends December 8, 2026.']), '2026-12-08');
  assert.equal(priceValidThrough(['AI credits are 300 per month until Dec 31, 2026.']), undefined);
  const keap = billingViews([{
    slug: 'keap-starting', product: 'Keap', plan: 'starting', amount: 320, period: 'month',
    vendorUrl: 'https://keap.com/pricing', checked: '2026-12-07',
    extra: ['$299 is an early termination fee, not the plan price.'],
  }])[0]!;
  assert.deepEqual(priceOffers(keap).map((offer) => offer.price), ['320']);
  assert.match(planSentence(keap), /\$299 is an early termination fee/);
  assert.equal(isSplitView(keap), true);
  const credits = billingViews([{
    slug: 'learnworlds-starter', product: 'LearnWorlds', plan: 'Starter', amount: 49, period: 'month',
    vendorUrl: 'https://www.learnworlds.com/pricing/', checked: '2026-12-07',
    extra: ['AI credits are 300 per month, and 3,000 per month until Dec 31, 2026.'],
  }])[0]!;
  assert.equal(isSplitView(credits), true);
  assert.deepEqual(priceOffers(credits).map((offer) => offer.price), ['49']);
});

test('a slack promo keeps the crossed-out price, the monthly price, and the annual price', async () => {
  const slack: VendorPage = { id: 'slack', names: ['Slack'], url: 'https://slack.com/pricing', hosts: ['slack.com'] };
  const html = [
    'Pro Drive productivity 50% off for 3 months* $8.75 $4.38 USD per user / month, when paying monthly $7.25 USD per user / month, when paying annually',
    'Business+ Scale 50% off for 3 months* $18 $9 USD per user / month, when paying monthly $15 USD per user / month, when paying annually',
    'To be eligible you must purchase online within the first 7 days of creating your team.',
  ].join(' ');
  const pages = await pagesFromVendor(slack, html, '2026-12-07');
  const pro = billingViews(pages).find((view) => view.plan === 'Pro');
  assert.ok(pro);
  const sentence = planSentence(pro);
  assert.match(sentence, /\$4\.38\/user\/month billed monthly/);
  assert.match(sentence, /\$7\.25\/user\/month billed yearly/);
  assert.match(sentence, /struck-through price is \$8\.75\/user\/month/);
  assert.match(sentence, /within 7 days of creating a team/);
  assert.deepEqual(priceOffers(pro).map((offer) => offer.price).sort(), ['4.38', '7.25', '8.75']);
  assert.equal(priceOffers(pro).some((offer) => offer.validThrough), false);
  const plus = billingViews(pages).find((view) => view.plan === 'Business+');
  assert.match(planSentence(plus!), /\$9\/user\/month billed monthly/);
  assert.match(planSentence(plus!), /\$15\/user\/month billed yearly/);
  assert.match(planSentence(plus!), /struck-through price is \$18\/user\/month/);
});

test('Business+ is recognized on a Slack price question', () => {
  const pages = [
    { slug: 'slack-business', product: 'Slack', plan: 'Business+', amount: 9, period: 'month' as const, vendorUrl: 'https://slack.com/pricing', checked: '2026-12-07', each: 'user', extra: ['The struck-through price is $18/user/month.'] },
    { slug: 'slack-business-annual', product: 'Slack', plan: 'Business+ annual', amount: 15, period: 'month' as const, vendorUrl: 'https://slack.com/pricing', checked: '2026-12-07', each: 'user', extra: ['The struck-through price is $18/user/month.'] },
  ];
  const reply = priceReply('Slack Business+ lists a monthly price per user, a struck-through monthly price, and a price when paying for a year. What are the three amounts?', pages);
  assert.equal(reply?.missing, undefined);
  assert.equal(reply?.hero, '$18/user');
  assert.match(reply?.caption ?? '', /\$9\/user\/month billed monthly/);
  assert.match(reply?.caption ?? '', /\$15\/user\/month billed yearly/);
});

test('a Keap early termination fee stays off the plan price', async () => {
  const keap: VendorPage = { id: 'keap', names: ['Keap'], url: 'https://keap.com/pricing', hosts: ['keap.com'] };
  const html = 'Starting at $ 320 /mo (Billed at $ 3,195 /year). You will be charged a $299 early termination fee if you cancel.';
  const pages = await pagesFromVendor(keap, html, '2026-12-07');
  const view = billingViews(pages).find((item) => item.plan === 'starting');
  assert.ok(view);
  const sentence = planSentence(view);
  assert.match(sentence, /\$320\/month billed monthly/);
  assert.match(sentence, /\$3,195 billed yearly/);
  assert.match(sentence, /\$299 is an early termination fee, not the plan price/);
  assert.deepEqual(priceOffers(view).map((offer) => offer.price).sort(), ['3195', '320']);
});

test('a klaviyo first month is not the ongoing price', async () => {
  const klaviyo: VendorPage = { id: 'klaviyo', names: ['Klaviyo'], url: 'https://www.klaviyo.com/pricing', hosts: ['klaviyo.com'] };
  const html = 'Recommended Marketing Scale across channels. $25 $1 /month Limited time: Get your first month of an eligible Klaviyo Marketing Plan for just $1, for up to 5,000 active profiles.';
  const pages = await pagesFromVendor(klaviyo, html, '2026-12-07');
  const view = billingViews(pages).find((item) => item.plan === 'Marketing');
  assert.ok(view);
  const sentence = planSentence(view);
  assert.match(sentence, /\$25\/month billed monthly/);
  assert.match(sentence, /The first month is \$1, for up to 5,000 active profiles/);
  assert.deepEqual(priceOffers(view).map((offer) => offer.price).sort(), ['1', '25']);
  assert.equal(priceOffers(view).some((offer) => offer.validThrough), false);
  assert.equal(priceOffers(view).some((offer) => offer.price === '1' && offer.name === 'first month'), true);
});
