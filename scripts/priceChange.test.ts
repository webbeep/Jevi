import assert from 'node:assert/strict';
import { test } from 'node:test';
import { billingViews, planSentence, type PricePage } from '../shared/pricePage.ts';
import { provenChanges } from '../server/priceChangeProof.ts';
import { changeLine } from '../server/priceChanges.ts';
import { priceReply } from '../server/priceAnswer.ts';

test('a price page states one sentence with both billing views', () => {
  const pages: PricePage[] = [
    { slug: 'beehiiv-lite', product: 'beehiiv', plan: 'Lite', amount: 59, period: 'month', vendorUrl: 'https://www.beehiiv.com/pricing.md', checked: '2026-12-07' },
    { slug: 'beehiiv-lite-annual', product: 'beehiiv', plan: 'Lite annual', amount: 49, period: 'month', vendorUrl: 'https://www.beehiiv.com/pricing.md', checked: '2026-12-07' },
  ];
  assert.equal(
    planSentence(billingViews(pages)[0]!),
    'beehiiv Lite costs $59/month billed monthly, $49/month billed yearly, checked Dec 7, 2026',
  );
});

test('re-verify keeps a row only when the archive and the vendor page disagree', () => {
  const rows = provenChanges();
  assert.equal(rows.length, 11);
  const by = (product: string, plan: string, basis: string) => rows.find((row) => row.product === product && row.plan === plan && row.basis === basis);
  assert.deepEqual(
    [by('LearnWorlds', 'Starter', 'monthly')?.oldAmount, by('LearnWorlds', 'Starter', 'monthly')?.newAmount],
    [29, 49],
  );
  assert.deepEqual(
    [by('LearnWorlds', 'Starter', 'yearly')?.oldAmount, by('LearnWorlds', 'Starter', 'yearly')?.newAmount],
    [24, 44],
  );
  assert.deepEqual(
    [by('Instantly', 'Hypergrowth', 'monthly')?.oldAmount, by('Instantly', 'Hypergrowth', 'monthly')?.newAmount],
    [97, 107],
  );
  assert.deepEqual([by('Surfer', 'Standard', 'yearly')?.oldAmount, by('Surfer', 'Standard', 'yearly')?.newAmount], [99, 119]);
  assert.deepEqual([by('Surfer', 'Pro', 'yearly')?.oldAmount, by('Surfer', 'Pro', 'yearly')?.newAmount], [182, 219]);
  assert.deepEqual(
    [by('Surfer', 'Peace of Mind', 'yearly')?.oldAmount, by('Surfer', 'Peace of Mind', 'yearly')?.newAmount],
    [299, 359],
  );
  assert.deepEqual(
    [by('Acuity Scheduling', 'Premium', 'monthly')?.oldAmount, by('Acuity Scheduling', 'Premium', 'monthly')?.newAmount],
    [61, 69],
  );
  assert.deepEqual(
    [by('Acuity Scheduling', 'Premium', 'yearly')?.oldAmount, by('Acuity Scheduling', 'Premium', 'yearly')?.newAmount],
    [49, 55],
  );
  assert.deepEqual(
    [by('Twenty', 'Organization', 'monthly')?.oldAmount, by('Twenty', 'Organization', 'monthly')?.newAmount],
    [19, 39],
  );
  assert.deepEqual([by('Keap', 'starting', 'monthly')?.oldAmount, by('Keap', 'starting', 'monthly')?.newAmount], [299, 320]);
  assert.deepEqual([by('Keap', 'starting', 'yearly')?.oldAmount, by('Keap', 'starting', 'yearly')?.newAmount], [2988, 3195]);
  for (const row of rows) {
    assert.notEqual(row.oldAmount, row.newAmount);
    assert.match(row.vendorUrl, /^https:\/\//);
    assert.match(row.archiveUrl, /^https:\/\/web\.archive\.org\/web\//);
    assert.match(changeLine(row), /was .+ on \d{4}-\d{2}-\d{2} and is .+ detected 2026-12-07/);
  }
});

test('the new vendor figure is the answer, and the old figure is not', () => {
  const pages: PricePage[] = [
    { slug: 'learnworlds-starter', product: 'LearnWorlds', plan: 'Starter', amount: 49, period: 'month', vendorUrl: 'https://www.learnworlds.com/pricing/', checked: '2026-12-07' },
    { slug: 'learnworlds-starter-annual', product: 'LearnWorlds', plan: 'Starter annual', amount: 44, period: 'month', vendorUrl: 'https://www.learnworlds.com/pricing/', checked: '2026-12-07' },
    { slug: 'surfer-standard-annual', product: 'Surfer', plan: 'Standard annual', amount: 119, period: 'month', vendorUrl: 'https://surfer.ai/pricing/', checked: '2026-12-07' },
    { slug: 'keap-starting', product: 'Keap', plan: 'starting', amount: 320, period: 'month', vendorUrl: 'https://keap.com/pricing', checked: '2026-12-07' },
    { slug: 'keap-starting-annual', product: 'Keap', plan: 'starting annual', amount: 3195, period: 'year', vendorUrl: 'https://keap.com/pricing', checked: '2026-12-07' },
    { slug: 'acuity-scheduling-premium', product: 'Acuity Scheduling', plan: 'Premium', amount: 69, period: 'month', vendorUrl: 'https://acuityscheduling.com/pricing', checked: '2026-12-07' },
    { slug: 'acuity-scheduling-premium-annual', product: 'Acuity Scheduling', plan: 'Premium annual', amount: 55, period: 'month', vendorUrl: 'https://acuityscheduling.com/pricing', checked: '2026-12-07' },
  ];
  assert.equal(priceReply('What is the LearnWorlds Starter price per month when billed monthly?', pages)?.hero, '$49');
  assert.equal(priceReply('What is the LearnWorlds Starter price per month when billed yearly?', pages)?.hero, '$44');
  assert.equal(priceReply('What is the Surfer Standard regular price per month when billed yearly?', pages)?.hero, '$119');
  assert.equal(priceReply('What is the Keap starting price per month when billed monthly?', pages)?.hero, '$320');
  assert.equal(priceReply('What is the Keap starting price when billed yearly?', pages)?.hero, '$3195');
  assert.equal(priceReply('What is the Acuity Scheduling Premium price per month when billed monthly?', pages)?.hero, '$69');
  assert.equal(priceReply('What is the Acuity Scheduling Premium price per month when billed yearly?', pages)?.hero, '$55');
});
