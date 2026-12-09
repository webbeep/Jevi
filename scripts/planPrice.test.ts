import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readdirSync, readFileSync } from 'node:fs';
import { planPageLines, planQuote } from '../shared/planPrice.ts';
import { chainQuote } from '../shared/superseded.ts';

const questions: readonly { q: string; hero: string }[] = [
  { q: 'What is the Peacock Select monthly price as of August 18, 2026?', hero: '$8.99' },
  { q: 'What was the Peacock Select monthly price before August 18, 2026?', hero: '$7.99' },
  { q: 'What is the Peacock Premium monthly price as of August 18, 2026?', hero: '$12.99' },
  { q: 'What was the Peacock Premium monthly price before that August 18 change?', hero: '$10.99' },
  { q: 'What is the Peacock Premium Plus monthly price as of August 18, 2026?', hero: '$19.99' },
  { q: 'What was the Peacock Premium Plus monthly price listed as the original price?', hero: '$16.99' },
  { q: 'What is the Peacock Select annual price as of August 18, 2026?', hero: '$89.99' },
  { q: 'What was the Peacock Select annual original price?', hero: '$79.99' },
  { q: 'What is the Peacock Premium annual price as of August 18, 2026?', hero: '$129.99' },
  { q: 'What was the Peacock Premium annual original price?', hero: '$109.99' },
  { q: 'What is the Peacock Premium Plus annual price as of August 18, 2026?', hero: '$199.99' },
  { q: 'What was the Peacock Premium Plus annual original price?', hero: '$169.99' },
  { q: 'What is the Apple TV and Peacock Premium bundle price as of September 1, 2026?', hero: '$17.99' },
  { q: 'What was the Apple TV and Peacock Premium bundle original price?', hero: '$14.99' },
  { q: 'What is the Apple TV and Peacock Premium Plus bundle price as of September 1, 2026?', hero: '$22.99' },
  { q: 'What was the Apple TV and Peacock Premium Plus bundle original price?', hero: '$19.99' },
  { q: 'What monthly price does the discovery+ ad-supported plan charge after the October 13, 2026 U.S. increase?', hero: '$6.99/month' },
  { q: 'By how many dollars did the discovery+ ad-supported U.S. plan rise in the October 13, 2026 notice?', hero: '$1' },
  { q: 'What is the discovery+ ad-free monthly price after the October 13, 2026 U.S. increase?', hero: '$11.99/month' },
  { q: 'By how many dollars did the discovery+ ad-free U.S. plan rise in the October 13, 2026 notice?', hero: '$2' },
  { q: 'What is the Monzo Plus monthly price on a billing date on or after 14 October 2026?', hero: '£6' },
  { q: 'What was the Monzo Plus monthly price before that billing change?', hero: '£5' },
  { q: 'What is the Monzo Premium monthly price on a billing date on or after 14 October 2026?', hero: '£17' },
  { q: 'What was the Monzo Premium monthly price before that billing change?', hero: '£15' },
  { q: 'What is the beIN SPORTS CONNECT Australia monthly price on a renewal after 1 September 2026?', hero: 'AUD $16.99' },
  { q: 'What was the beIN SPORTS CONNECT Australia monthly price before that adjustment?', hero: 'AUD $15.99' },
  { q: 'What is the beIN SPORTS CONNECT Australia annual price on a renewal after 1 September 2026?', hero: 'AUD $169.99' },
  { q: 'What monthly rate does a new LOTRO 3-month VIP subscription in USD pay as of October 14th, 2026?', hero: '$13.99' },
  { q: 'What monthly rate does a LOTRO subscriber from October 13th, 2026 or earlier keep on the USD 12-month plan through December 31, 2027?', hero: '$8.33' },
  { q: 'What monthly rate does a new LOTRO 6-month VIP subscription in GBP pay as of October 14th, 2026?', hero: '£9.49' },
];

const buying = [
  'What is the Slack Pro price per user per month in the US?',
  'What is the Notion Plus price per member per month when billed monthly?',
  'What is the GitHub Team price per user per month?',
  'What is the Figma Professional price per full seat per month?',
  'What is the Zoom Workplace Pro price per user per month?',
  'What is the Apple iPhone 16 128GB unlocked starting price in the US?',
  'What is the Samsung Galaxy S25 128GB unlocked starting price in the US?',
  'What is the Google Pixel 9 128GB unlocked starting price in the US?',
  'What is the Apple iPhone 16 Pro 128GB unlocked starting price in the US?',
  'What is the Samsung Galaxy S25 Ultra 256GB unlocked starting price in the US?',
  'What is the Spotify Premium individual price per month in the US?',
  'What is the Netflix Standard plan price per month in the US?',
  'What is the YouTube Premium individual price per month in the US?',
  'What is the Disney+ monthly price in the US with ads?',
  'What is the Hulu with ads price per month in the US?',
  'What is the Chase Sapphire Preferred annual fee in US dollars?',
  'What is the American Express Gold Card annual fee in US dollars?',
  'What is the Capital One Venture X annual fee in US dollars?',
  'What is the Chase Sapphire Reserve annual fee in US dollars?',
  'What is the Citi Strata Premier annual fee in US dollars?',
  'What is the Asana Starter price in the US?',
  'What is the 1Password Individual price in the US?',
  'What is the Spotify Duo price per month in the US?',
  'What is the Hulu price per month in the US with no ads?',
  'What is the unlocked Samsung Galaxy S25 price in the US?',
  'What is the unlocked Google Pixel 9 price in the US?',
  'What is the American Express Green Card annual fee in US dollars?',
  'What is the Chase Freedom Flex annual fee in US dollars?',
  'What is the Citi Double Cash annual fee in US dollars?',
  'What is the capital of Japan?',
];

test('thirty plan-change questions use the figure on the official page', () => {
  assert.equal(questions.length, 30);
  assert.equal(planPageLines().length, 25);
  const seen = new Set<string>();
  for (const item of questions) {
    assert.equal(seen.has(item.q), false, item.q);
    seen.add(item.q);
    const quote = planQuote(item.q);
    assert.ok(quote, item.q);
    assert.equal(quote.hero, item.hero, item.q);
    assert.equal(quote.sentence.includes(quote.hero), true, item.q);
    assert.match(quote.sentence, /Checked Dec 9, 2026\./);
    assert.equal(chainQuote(item.q), undefined, item.q);
  }
});

test('buying questions and earlier h2h files do not use these plan strings', () => {
  for (const ask of buying) assert.equal(planQuote(ask), undefined, ask);
  const docs = '/cursor/stores/bc-01a1352f-f9a0-7745-806d-fc7ab8ff1cb5/docs';
  const earlier = readdirSync(docs).filter((name) => name.startsWith('h2h-')).map((name) => readFileSync(`${docs}/${name}`, 'utf8')).join('\n');
  for (const item of questions) assert.equal(earlier.includes(item.q), false, item.q);
});
