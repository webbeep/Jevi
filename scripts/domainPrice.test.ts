import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aiTermQuote, aiTermSentence, compareAsk, compareHeroCents, compareMissing, compareQuote, compareSentence, domainAsk, domainCompareLines, domainMissing, domainPageLine, domainPageLines, domainQuote, domainSentence, tldAsked } from '../shared/domainPrice.ts';
import { moneyText } from '../shared/pricePage.ts';
import { PORKBUN_TLDS } from '../shared/porkbunPrices.ts';

function hero(query: string): string | undefined {
  const quote = domainQuote(query);
  return quote ? moneyText(quote.cents / 100) : undefined;
}

test('Porkbun first year and renewal stay on the list price', () => {
  assert.equal(PORKBUN_TLDS.shop?.registration, 206);
  assert.equal(PORKBUN_TLDS.shop?.renewal, 3141);
  assert.equal(PORKBUN_TLDS.shop?.transfer, 3141);
  assert.equal(PORKBUN_TLDS.store?.registration, 257);
  assert.equal(PORKBUN_TLDS.store?.renewal, 4377);
  assert.equal(PORKBUN_TLDS.online?.registration, 196);
  assert.equal(PORKBUN_TLDS.online?.renewal, 2884);
  assert.equal(PORKBUN_TLDS.com?.registration, 1181);
  assert.equal(PORKBUN_TLDS.com?.renewal, 1181);
  assert.equal(PORKBUN_TLDS.ai?.registration, 8270);
  assert.equal(PORKBUN_TLDS.ai?.renewal, 8270);
  assert.equal(PORKBUN_TLDS.ai?.transfer, undefined);
  assert.equal(PORKBUN_TLDS.cv?.registration, 236);
  assert.equal(PORKBUN_TLDS.cv?.renewal, 803);
  assert.equal(PORKBUN_TLDS.cv?.transfer, undefined);
  assert.equal(hero('renewal price of .shop at Porkbun'), '$31.41');
  assert.equal(hero('first-year registration of .store at Porkbun'), '$2.57');
  assert.equal(hero('total to keep .shop for 5 years at Porkbun'), '$127.70');
  assert.equal(hero('total to keep .shop for 2 years at Porkbun'), '$33.47');
  assert.equal(hero('total to keep .shop for 3 years at Porkbun'), '$64.88');
  assert.equal(hero('renewal price of .com at Porkbun'), '$11.81');
  assert.equal(hero('total to keep .ai for 5 years at Porkbun'), '$413.50');
});

test('a transfer is one year only when it matches renewal', () => {
  assert.equal(hero('transfer price of .shop at Porkbun'), '$31.41');
  const query = 'transfer price of .ai at Porkbun';
  assert.equal(domainQuote(query), undefined);
  const term = aiTermQuote(query);
  assert.equal(term?.kind, 'transfer');
  assert.equal(term && term.kind === 'transfer' ? term.cents : 0, 16509);
  const sentence = term ? aiTermSentence(term) : '';
  assert.match(sentence, /\$165\.09/);
  assert.match(sentence, /includes a 2-year renewal/);
  assert.match(sentence, /not a one-year price/);
  assert.equal(sentence.includes('for one year'), false);
  assert.match(domainSentence(domainQuote('total to keep .online for 2 years at Porkbun')!), /first year is \$1\.96 and the other year renews at \$28\.84/);
});

test('the domains page states both prices and the same-price controls', () => {
  const shop = domainPageLine('shop') ?? '';
  assert.match(shop, /first year is \$2\.06 and renewal is \$31\.41/);
  assert.match(shop, /Two years is \$33\.47/);
  assert.match(shop, /Five years is \$127\.70/);
  assert.match(shop, /https:\/\/porkbun\.com\/products\/domains/);
  const com = domainPageLine('com') ?? '';
  assert.match(com, /same price/);
  assert.match(com, /both \$11\.81/);
  const ai = domainPageLine('ai') ?? '';
  assert.match(ai, /same price/);
  assert.match(ai, /both \$82\.70/);
  assert.match(ai, /minimum term of 2 years/);
  assert.match(ai, /minimum to register is \$165\.40/);
  assert.match(ai, /\$165\.09 and includes a 2-year renewal/);
  assert.equal(ai.includes('for one year'), false);
  assert.equal((domainPageLine('com.ai') ?? '').includes('minimum term'), false);
  const lines = domainPageLines();
  assert.equal(lines.filter((line) => line.includes('is the same price')).length, 3);
  assert.ok(lines.length > 100);
  assert.equal(tldAsked('renewal price of .co.uk at Porkbun'), 'co.uk');
  assert.equal(domainAsk('What is the Slack Pro price per user per month?'), false);
  assert.equal(compareAsk('What is the Slack Pro price per user per month?'), false);
  assert.equal(compareAsk('renewal price of .shop at Porkbun'), false);
});

test('a 5-year flip names the cheaper total and the first-year winner', () => {
  const query = 'which is cheaper over 5 years at Porkbun, .org or .xyz?';
  const quote = compareQuote(query);
  assert.ok(quote);
  assert.equal(quote?.cheaper, 'org');
  assert.equal(quote?.firstCheaper, 'xyz');
  assert.equal(compareHeroCents(quote!), 5534);
  const sentence = compareSentence(quote!);
  assert.match(sentence, /\.org is cheaper than \.xyz/);
  assert.match(sentence, /\$55\.34/);
  assert.match(sentence, /\$58\.88/);
  assert.match(sentence, /first year plus 4 renewals/);
  assert.match(sentence, /\$7\.98 plus 4 times \$11\.84/);
  assert.match(sentence, /\$2\.04 plus 4 times \$14\.21/);
  assert.match(sentence, /In the first year, \.xyz is cheaper/);
  const online = compareQuote('which is cheaper over 5 years at Porkbun, .xyz or .online?');
  assert.equal(online?.cheaper, 'xyz');
  assert.equal(online?.firstCheaper, 'online');
  assert.equal(compareHeroCents(online!), 5888);
  const us = compareQuote('which is cheaper over 5 years at Porkbun, .us or .xyz?');
  assert.equal(us?.cheaper, 'us');
  assert.equal(compareHeroCents(us!), 3243);
  const gap = compareQuote('how much more does .xyz cost than .org over 5 years at Porkbun');
  assert.equal(gap?.mode, 'gap');
  assert.equal(compareHeroCents(gap!), 354);
  assert.match(compareSentence(gap!), /\$3\.54 more than \.org/);
  const two = compareQuote('which is cheaper over 2 years at Porkbun, .org or .xyz?');
  assert.equal(two?.cheaper, 'xyz');
  assert.equal(compareHeroCents(two!), 1625);
  const three = compareQuote('which is cheaper over 3 years at Porkbun, .org or .xyz?');
  assert.equal(three?.cheaper, 'xyz');
  assert.equal(compareHeroCents(three!), 3046);
});

test('a comparison with a missing extension has no winner and no dollar', () => {
  const query = 'which is cheaper over 5 years at Porkbun, .org or .notald?';
  assert.equal(compareAsk(query), true);
  assert.equal(compareQuote(query), undefined);
  const missing = compareMissing(query);
  assert.match(missing, /not in the checked Porkbun list/);
  assert.match(missing, /no winner/);
  assert.equal(missing.includes('$'), false);
  const minimum = aiTermQuote('minimum term to register .ai at Porkbun');
  assert.equal(minimum?.kind, 'minimum');
  assert.equal(minimum && minimum.kind === 'minimum' ? minimum.cents : 0, 16540);
  const shop = aiTermQuote('minimum term to register .shop at Porkbun');
  assert.equal(shop?.kind, 'unstated');
  assert.equal(aiTermSentence(shop!).includes('$'), false);
  const lines = domainCompareLines();
  assert.ok(lines.length >= 20);
  assert.ok(lines.some((line) => line.includes('.org is cheaper than .xyz') && line.includes('$55.34') && line.includes('$58.88')));
  assert.ok(lines.some((line) => line.includes('.xyz is cheaper than .online') && line.includes('$58.88') && line.includes('$117.32')));
  assert.ok(lines.some((line) => line.includes('.us is cheaper than .xyz') && line.includes('$32.43')));
});
