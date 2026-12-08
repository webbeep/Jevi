import assert from 'node:assert/strict';
import { test } from 'node:test';
import { billingViews } from '../shared/pricePage.ts';
import { billedSeats, seatPageLine, seatRuleFor, seatTotal } from '../shared/seatMath.ts';
import { seatPriceReply } from '../server/priceAnswer.ts';
import type { PricePage } from '../shared/pricePage.ts';

const asana = seatRuleFor('Asana', 'Starter')!;
const monday = seatRuleFor('Monday', 'Basic')!;
const slack = seatRuleFor('Slack', 'Pro')!;

test('Asana bills the blocks its pricing page states', () => {
  assert.equal(billedSeats(1, asana), 2);
  assert.equal(billedSeats(4, asana), 4);
  assert.equal(billedSeats(5, asana), 5);
  assert.equal(billedSeats(6, asana), 10);
  assert.equal(billedSeats(11, asana), 15);
  assert.equal(billedSeats(16, asana), 20);
  assert.equal(billedSeats(26, asana), 30);
  assert.equal(billedSeats(31, asana), 40);
  assert.equal(billedSeats(101, asana), 125);
});

test('Monday starts at 3 seats and then uses multiples of 5', () => {
  assert.equal(billedSeats(1, monday), 3);
  assert.equal(billedSeats(3, monday), 3);
  assert.equal(billedSeats(4, monday), 5);
  assert.equal(billedSeats(5, monday), 5);
  assert.equal(billedSeats(6, monday), 10);
  assert.equal(billedSeats(11, monday), 15);
  assert.equal(billedSeats(16, monday), 20);
  assert.equal(billedSeats(26, monday), 30);
  assert.equal(billedSeats(31, monday), 35);
});

test('Slack bills one seat per person', () => {
  assert.equal(billedSeats(1, slack), 1);
  assert.equal(billedSeats(6, slack), 6);
  assert.equal(billedSeats(31, slack), 31);
});

function page(partial: Partial<PricePage> & Pick<PricePage, 'product' | 'plan' | 'amount'>): PricePage {
  return {
    slug: `${partial.product}-${partial.plan}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    period: 'month',
    vendorUrl: 'https://example.com/pricing',
    checked: '2026-12-08',
    ...partial,
  };
}

const pages: PricePage[] = [
  page({ product: 'Asana', plan: 'Starter', amount: 13.49, vendorUrl: 'https://asana.com/pricing' }),
  page({ product: 'Asana', plan: 'Starter annual', amount: 10.99, vendorUrl: 'https://asana.com/pricing' }),
  page({ product: 'Asana', plan: 'Unlimited', amount: 30.49, vendorUrl: 'https://asana.com/pricing' }),
  page({ product: 'Asana', plan: 'Unlimited annual', amount: 24.99, vendorUrl: 'https://asana.com/pricing' }),
  page({ product: 'Monday', plan: 'Basic', amount: 9, vendorUrl: 'https://monday.com/pricing' }),
  page({ product: 'Monday', plan: 'Standard', amount: 12, vendorUrl: 'https://monday.com/pricing' }),
  page({ product: 'Monday', plan: 'Pro', amount: 19, vendorUrl: 'https://monday.com/pricing' }),
  page({ product: 'Slack', plan: 'Pro', amount: 4.38, vendorUrl: 'https://slack.com/pricing', extra: ['The struck-through price is $8.75/user/month.'] }),
  page({ product: 'Slack', plan: 'Pro annual', amount: 7.25, vendorUrl: 'https://slack.com/pricing', extra: ['The struck-through price is $8.75/user/month.'] }),
  page({ product: 'Slack', plan: 'Business+', amount: 9, vendorUrl: 'https://slack.com/pricing', extra: ['The struck-through price is $18/user/month.'] }),
  page({ product: 'Slack', plan: 'Business+ annual', amount: 15, vendorUrl: 'https://slack.com/pricing', extra: ['The struck-through price is $18/user/month.'] }),
];

test('team totals use the billed seat count and the yearly rate', () => {
  const starter = seatPriceReply('6 people on Asana Starter billed yearly, total per year?', pages);
  assert.equal(starter?.hero, '$1,318.80');
  assert.match(starter?.caption ?? '', /10 billed seats/);
  assert.match(starter?.caption ?? '', /asana.com\/pricing/);
  assert.match(starter?.caption ?? '', /Dec 8, 2026/);
  const one = seatPriceReply('1 person on Asana Advanced billed yearly, total per year?', pages);
  assert.equal(one?.hero, '$599.76');
  assert.match(one?.caption ?? '', /2 billed seats/);
  const monday = seatPriceReply('6 people on Monday Basic billed yearly, total per year?', pages);
  assert.equal(monday?.hero, '$1,080');
  assert.match(monday?.caption ?? '', /10 billed seats/);
  assert.match(monday?.caption ?? '', /support.monday.com/);
  const slack = seatPriceReply('6 people on Slack Pro billed yearly, total per year?', pages);
  assert.equal(slack?.hero, '$522');
  const monthly = seatPriceReply('6 people on Monday Basic billed monthly, total per month?', pages);
  assert.equal(monthly?.hero, undefined);
  assert.match(monthly?.missing ?? '', /does not state/);
  assert.equal(/\$\d/.test(monthly?.missing ?? ''), false);
  const blended = seatPriceReply('6 people on Slack Pro billed monthly, total per year?', pages);
  assert.equal(blended?.hero, undefined);
  assert.match(blended?.missing ?? '', /does not state/);
  const month = seatPriceReply('6 people on Slack Pro billed monthly, total per month?', pages);
  assert.equal(month?.hero, '$52.50');
  assert.match(month?.caption ?? '', /\$26\.28 for the first 3 months/);
});

test('the seats page line matches the four yearly totals', () => {
  const view = billingViews(pages).find((item) => item.product === 'Monday' && item.plan === 'Basic')!;
  const line = seatPageLine(view) ?? '';
  assert.match(line, /seat floor is 3/);
  assert.match(line, /1 person is \$324 a year for 3 billed seats/);
  assert.match(line, /6 people is \$1,080 a year for 10 billed seats/);
  assert.match(line, /11 people is \$1,620 a year for 15 billed seats/);
  assert.match(line, /31 people is \$3,780 a year for 35 billed seats/);
  assert.match(line, /checked Dec 8, 2026/);
});

test('a seat total is not a per-seat price question', () => {
  assert.equal(seatTotal(billingViews(pages).find((item) => item.product === 'Slack' && item.plan === 'Pro')!, 6, 'yearly', 'year')?.total, 522);
});
