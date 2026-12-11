import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deskLinesFor, deskPageLines, deskQuote, filedOrPublishedWithin72 } from '../shared/desk72.ts';

const questions: readonly { q: string; hero: string; bucket: string }[] = [
  { q: 'What monthly quoting-pool stipend does the Texas Stock Exchange public-inspection filing assign to a Tier I security?', hero: '$2,500', bucket: 'pi' },
  { q: 'What monthly execution-pool stipend does the Texas Stock Exchange filing assign to a Tier I security?', hero: '$2,500', bucket: 'pi' },
  { q: 'What monthly quoting-pool stipend does the Texas Stock Exchange filing assign to a Tier II security?', hero: '$5,000', bucket: 'pi' },
  { q: 'What monthly execution-pool stipend does the Texas Stock Exchange filing assign to a Tier II security?', hero: '$5,000', bucket: 'pi' },
  { q: 'What monthly quoting-pool stipend does the Texas Stock Exchange filing assign to a Tier III security?', hero: '$10,000', bucket: 'pi' },
  { q: 'What monthly execution-pool stipend does the Texas Stock Exchange filing assign to a Tier III security?', hero: '$10,000', bucket: 'pi' },
  { q: 'What is today\'s Texas orange and grapefruit assessment per 7/10-bushel carton?', hero: '$0.04', bucket: 'day' },
  { q: 'What assessment applies to Texas grapefruit starting January 7, 2027?', hero: '$0.07', bucket: 'day' },
  { q: 'What entry fee does Nasdaq charge today for a Capital Market listing of up to 15 million shares?', hero: '$50,000', bucket: 'day' },
  { q: 'What Nasdaq Capital Market entry fee applies on January 1, 2027 for a first listing of up to 15 million shares?', hero: '$75,000', bucket: 'day' },
  { q: 'What is the current Nasdaq Global Market all-inclusive annual fee for equity securities, up to 10 million shares?', hero: '$59,500', bucket: 'day' },
  { q: 'What is the Nasdaq Global Market all-inclusive annual fee for equity securities, up to 10 million shares, on January 1, 2027?', hero: '$63,000', bucket: 'day' },
  { q: 'What is the current Nasdaq Global Market all-inclusive annual fee for equity securities over 150 million shares?', hero: '$199,000', bucket: 'day' },
  { q: 'What Nasdaq Global Market all-inclusive annual fee for equity securities over 150 million shares applies on January 1, 2027?', hero: '$205,000', bucket: 'day' },
  { q: 'What is the current Nasdaq Capital Market all-inclusive annual fee for equity securities up to 10 million shares?', hero: '$56,000', bucket: 'day' },
  { q: 'What is the Nasdaq Capital Market all-inclusive annual fee for equity securities up to 10 million shares on January 1, 2027?', hero: '$59,500', bucket: 'day' },
  { q: 'What is the current Nasdaq Global Market ADR annual fee for up to 10 million ADRs?', hero: '$59,500', bucket: 'day' },
  { q: 'What Nasdaq Global Market ADR annual fee for up to 10 million ADRs applies in 2027?', hero: '$63,000', bucket: 'day' },
  { q: 'What is the 2026 commercial webcaster royalty per subscription performance?', hero: '$0.0032', bucket: 'older' },
  { q: 'What is the 2027 commercial webcaster royalty per subscription performance?', hero: '$0.0034', bucket: 'older' },
  { q: 'What is the 2026 commercial webcaster royalty per nonsubscription performance?', hero: '$0.0026', bucket: 'older' },
  { q: 'What is the 2027 commercial webcaster royalty per nonsubscription performance?', hero: '$0.0027', bucket: 'older' },
  { q: 'What is the 2026 noncommercial webcaster royalty per performance above 159,140 ATH?', hero: '$0.0026', bucket: 'older' },
  { q: 'What is the 2027 noncommercial webcaster royalty per performance above 159,140 ATH?', hero: '$0.0027', bucket: 'older' },
  { q: 'What is the Nasdaq ISE options regulatory fee per contract side today?', hero: '$0.0060', bucket: 'older' },
  { q: 'What was the Nasdaq ISE options regulatory fee before December 1, 2026?', hero: '$0.0070', bucket: 'older' },
  { q: 'What is the current fee for deterring overweight items found in the postal system?', hero: '$200.00', bucket: 'older' },
  { q: 'What will the fee for deterring overweight items be in 2027?', hero: '$400.00', bucket: 'older' },
  { q: 'What transaction fee does Cboe charge per contract for Binary KPI Options?', hero: '$0.00', bucket: 'older' },
  { q: 'What options regulatory fee does Cboe charge for Binary KPI Options?', hero: '$0.00', bucket: 'older' },
];

test('thirty fresh questions use the figure read for the year they name', () => {
  assert.equal(questions.length, 30);
  for (const item of questions) {
    const quote = deskQuote(item.q);
    assert.ok(quote, item.q);
    assert.equal(quote.hero, item.hero, item.q);
    assert.equal(quote.bucket, item.bucket, item.q);
    assert.match(quote.sentence, /Filed for public inspection on /);
    assert.match(quote.sentence, /publishes /);
    assert.match(quote.sentence, /effective /);
    assert.equal(quote.sentence.includes(quote.hero), true);
  }
});

test('the page lists the same figures, newest filing first, and keeps both links', () => {
  const lines = deskPageLines();
  assert.match(lines[0] ?? '', /Filed for public inspection on December 11, 2026/);
  const shorebased = lines.find((line) => line.includes('Shorebased Individual Fishing Quota')) ?? '';
  assert.match(shorebased, /3\.0 percent/);
  assert.match(shorebased, /2026-25345/);
  assert.match(shorebased, /Checked Dec 11, 2026/);
  assert.match(lines.find((line) => line.startsWith('Texas orange')) ?? '', /\$0\.04 before January 7, 2027, and \$0\.07/);
  assert.match(lines.find((line) => line.includes('deterring overweight')) ?? '', /\$200\.00 before January 17, 2027, and \$400\.00/);
  assert.match(lines.find((line) => line.includes('per subscription performance')) ?? '', /\$0\.0032 for 2026 and \$0\.0034 for 2027/);
  assert.equal(lines.some((line) => line.includes('https://www.federalregister.gov/documents/2026/12/08/2026-24827/')), true);
  assert.equal(lines.some((line) => line.includes('public-inspection/2026-24904')), true);
  const filed = lines.map((line) => line.indexOf('Filed for public inspection on'));
  assert.equal(filed.every((index) => index > 0), true);
});

test('a public-inspection list keeps only documents filed or published within 72 hours', () => {
  const now = Date.parse('2026-12-11T16:32:00Z');
  const groundfish = { number: '2026-25345', filedAt: '2026-12-11T08:45:00.000-05:00', publicationDate: '2026-12-14' };
  const stale = { number: '2026-24716', filedAt: '2026-12-04T08:45:00.000-05:00', publicationDate: '2026-12-07' };
  assert.equal(filedOrPublishedWithin72(groundfish, now), true);
  assert.equal(filedOrPublishedWithin72(stale, now), false);
  const lines = deskLinesFor([groundfish, stale], now);
  assert.equal(lines.length, 4);
  assert.equal(lines.every((line) => line.includes('2026-25345')), true);
  assert.equal(lines.some((line) => /2026-24716|2026-24717|2026-24730|2026-24792|2026-24812|2026-24827|2026-24904/.test(line)), false);
});
