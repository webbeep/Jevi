import assert from 'node:assert/strict';
import { test } from 'node:test';
import { priceReply } from '../server/priceAnswer.ts';
import { renameLine, type PricePage } from '../shared/pricePage.ts';
import { usps2027Quote } from '../shared/usps2027.ts';

function page(plan: string, amount: number, period: 'month' | 'year'): PricePage {
  return {
    slug: `notion-${plan.toLowerCase().replace(/\s+/g, '-')}`,
    product: 'Notion',
    plan,
    amount,
    period,
    vendorUrl: 'https://www.notion.com/pricing',
    checked: '2026-12-10',
  };
}

test('a price with both periods labels the monthly figure as billed monthly', () => {
  const reply = priceReply('What does Notion Pro cost?', [
    page('Pro', 12, 'month'),
    page('Pro annual', 10, 'month'),
  ]);
  assert.equal(reply?.hero, '$12');
  assert.equal(reply?.label, 'Pro, billed monthly');
  assert.match(reply?.caption ?? '', /\$10\/month billed yearly/);
  assert.equal(reply?.plan, 'Pro');
});

test('an annual ask does not use the monthly figure', () => {
  const reply = priceReply('What is the Notion Pro price billed annually?', [
    page('Pro', 12, 'month'),
    page('Pro annual', 10, 'month'),
  ]);
  assert.equal(reply?.hero, '$10');
  assert.equal(reply?.label, 'Pro, billed annually');
});

test('a monthly ask with only an annual figure says the page has no separate monthly price', () => {
  const reply = priceReply('What is the Notion Pro price per month?', [page('Pro annual', 10, 'month')]);
  assert.equal(reply?.hero, '$10');
  assert.equal(reply?.label, 'Pro, billed annually');
  assert.match(reply?.caption ?? '', /does not state a separate monthly price/);
});

test('a rename keeps the date the page states', () => {
  const pageText = 'Business was renamed from Pro on March 4, 2026. The price is $20 per month.';
  assert.equal(renameLine('Business', pageText), 'renamed from Pro on March 4, 2026');
  assert.equal(renameLine('Business', 'Business was formerly called Pro.'), undefined);
  assert.equal(renameLine('Starter', pageText), undefined);
});

test('the USPS 2027 recommendation does not invent a Forever stamp price', () => {
  const average = usps2027Quote('What shipping price adjustment does USPS recommend for January 17, 2027?');
  assert.equal(average.hero, '5.9 percent');
  assert.match(average.sentence, /January 17, 2027/);
  assert.equal(average.sentence.includes('$0.82'), false);
  const fuel = usps2027Quote('Did USPS make the fuel surcharge permanent in Federal Register 2026-24730?');
  assert.equal(fuel.hero, '11 percent');
  assert.match(fuel.sentence, /permanent/);
  const stamp = usps2027Quote('Does the November 12, 2026 USPS notice change the Forever stamp price in 2027?');
  assert.equal(stamp.hero, 'No change');
  assert.match(stamp.sentence, /does not state a Forever stamp price/);
  assert.equal(stamp.sentence.includes('$0.82'), false);
  const local = usps2027Quote('What is the USPS Connect Local increase effective January 17, 2027?');
  assert.equal(local.hero, '6.0 percent');
});
