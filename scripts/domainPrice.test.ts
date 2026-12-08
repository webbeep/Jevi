import assert from 'node:assert/strict';
import { test } from 'node:test';
import { domainAsk, domainMissing, domainPageLine, domainPageLines, domainQuote, domainSentence, tldAsked } from '../shared/domainPrice.ts';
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
  assert.equal(domainAsk(query), true);
  assert.equal(domainQuote(query), undefined);
  assert.equal(domainMissing(query).includes('$'), false);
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
  assert.equal(ai.includes('165.09'), false);
  const lines = domainPageLines();
  assert.equal(lines.filter((line) => line.includes('is the same price')).length, 3);
  assert.ok(lines.length > 100);
  assert.equal(tldAsked('renewal price of .co.uk at Porkbun'), 'co.uk');
  assert.equal(domainAsk('What is the Slack Pro price per user per month?'), false);
});
