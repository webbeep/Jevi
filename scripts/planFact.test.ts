import assert from 'node:assert/strict';
import { test } from 'node:test';
import { factReply } from '../server/factAnswer.ts';
import { factChanges } from '../server/planFactProof.ts';
import { ledgerChanges } from '../server/priceChanges.ts';

test('limit and basis rows stay only when the archive and the vendor extract disagree', () => {
  const rows = factChanges();
  assert.equal(rows.length, 12);
  const hero = (slug: string) => rows.find((row) => row.slug === slug)?.hero;
  assert.equal(hero('twenty-pro-workflow-credits'), '1 credit/user/month');
  assert.equal(hero('twenty-pro-ai-tasks'), 'about 100 AI tasks/week per member');
  assert.equal(hero('twenty-organization-ai-tasks'), 'about 500 AI tasks/week per member');
  assert.equal(hero('twenty-organization-credits'), '4 credits/user/month');
  assert.equal(hero('learnworlds-learning-center-groups'), 'up to 200 users each');
  assert.equal(hero('learnworlds-starter-ai-credits'), '300 per month, 3,000 until Dec 31, 2026');
  assert.equal(hero('learnworlds-pro-trainer-ai-credits'), '500 per month, 5,000 until Dec 31, 2026');
  assert.equal(hero('learnworlds-learning-center-ai-credits'), '1,000 per month, 10,000 until Dec 31, 2026');
  assert.equal(hero('learnworlds-starter-enrollment'), '$5 per course enrollment');
  assert.equal(hero('acuity-premium-monthly-basis'), '$69 is billed monthly');
  assert.equal(hero('surfer-standard-regular'), '$119/month is the regular yearly price');
  assert.equal(hero('keap-starting-versus-fee'), '$320/month, and $299 is the early termination fee');
  for (const row of rows) {
    assert.match(row.sentence, /^As of Dec 7, 2026,/);
    assert.match(row.archiveUrl, /^https:\/\/web\.archive\.org\/web\//);
    assert.notEqual(row.kind, 'amount');
  }
});

test('a limit question hits one row, and a plain price question does not', () => {
  const changes = ledgerChanges();
  assert.equal(
    factReply('What workflow credit allowance does Twenty list for Pro?', changes)?.hero,
    '1 credit/user/month',
  );
  assert.equal(
    factReply('How many AI tasks per week does Twenty list for Pro?', changes)?.hero,
    'about 100 AI tasks/week per member',
  );
  assert.equal(
    factReply('Is $299 the Keap starting monthly price?', changes)?.hero,
    '$320/month, and $299 is the early termination fee',
  );
  assert.equal(factReply('What is the Keap starting price per month when billed monthly?', changes), undefined);
  assert.equal(
    factReply('Acuity Scheduling lists Premium at $55 and $69. Which is billed monthly?', changes)?.hero,
    '$69 is billed monthly',
  );
  assert.equal(
    factReply('How many AI tasks per week does Twenty list for the Organization plan?', changes)?.hero,
    'about 500 AI tasks/week per member',
  );
  assert.equal(
    factReply('How many workflow credits per user does the Twenty Organization plan include?', changes)?.hero,
    '4 credits/user/month',
  );
});
