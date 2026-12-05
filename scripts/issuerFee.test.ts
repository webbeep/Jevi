import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cardsNamed, feeAsk, filingOrWiki } from '../server/issuerCatalog';
import { annualFeeNear, citeFeeNode } from '../server/issuerFee';
import type { CardNode } from '../shared/card';
import type { SearchResult } from '../shared/types';

const preferred = cardsNamed('Chase Sapphire Preferred annual fee');
assert.equal(preferred.length, 1);
assert.equal(preferred[0]?.id, 'sapphire-preferred');
assert.equal(cardsNamed('Capital One Venture X annual fee')[0]?.id, 'venture-x');
assert.equal(cardsNamed('Capital One Venture annual fee')[0]?.id, 'venture');
assert.equal(feeAsk('Chase Sapphire Reserve annual fee'), true);
assert.equal(feeAsk('Slack Pro price'), false);

const page = '<p>Credit line $10,000</p><p>Annual fee $95</p><p>A filing listed $3,000</p>';
assert.equal(annualFeeNear(page), 95);
assert.equal(annualFeeNear('Minimum finance charge $0.50. Annual fee - $95.'), 95);
assert.equal(annualFeeNear('No Annual Fee (14) elsewhere. $795 annual fee.'), 795);
assert.equal(annualFeeNear('$795 annual fee ; $195 for each authorized user'), 795);
assert.equal(annualFeeNear('Annual Fee:$325'), 325);
assert.equal(annualFeeNear('The annual fee is $795. A welcome bonus requires $4,000.'), 795);
assert.equal(annualFeeNear('The annual fee for the American Express Gold Card is $325. Additional Cards (up to the first 5) have a $0 annual fee. The annual fee for the sixth Additional Card is $35.'), 325);
assert.equal(annualFeeNear('No fee is published here, only a $3,000 figure.'), undefined);
assert.equal(annualFeeNear('Annual fee $1,000'), undefined);

assert.equal(filingOrWiki('https://files.consumerfinance.gov/f/documents/cfpb_card.pdf'), true);
assert.equal(filingOrWiki('https://en.wikipedia.org/wiki/American_Express'), true);
assert.equal(filingOrWiki('https://creditcards.chase.com/rewards-credit-cards/sapphire/preferred'), false);

const source: SearchResult = {
  title: 'Chase Sapphire Reserve',
  url: 'https://creditcards.chase.com/rewards-credit-cards/sapphire/reserve',
  snippet: 'Annual fee $795',
  content: 'Annual fee $795',
  domain: 'creditcards.chase.com',
  engines: ['web'],
};
const hero = citeFeeNode('Chase Sapphire Reserve annual fee', [source], { type: 'hero', value: '$3,000', label: 'Annual fee' });
assert.equal(hero.type === 'hero' && hero.value, '$795');
const text = citeFeeNode('Chase Sapphire Reserve annual fee', [source], { type: 'text', text: 'The annual fee is $3,000.' });
assert.equal(text.type === 'text' && text.text, 'The annual fee is $795.');
const gold: SearchResult = { ...source, url: 'https://www.americanexpress.com/us/credit-cards/card/gold-card/', snippet: 'Annual fee $325', content: 'Annual fee $325', domain: 'americanexpress.com' };
const zero = citeFeeNode('What is the American Express Gold Card annual fee in US dollars?', [gold], { type: 'text', text: '$0.' });
assert.equal(zero.type === 'text' && zero.text, '$325.');
const split = citeFeeNode('What is the American Express Gold Card annual fee in US dollars?', [gold], { type: 'text', text: 'The annual fee is $325, or $0.' });
assert.equal(split.type === 'text' && split.text, '$325.');

console.log('issuer fee ok');

function heroValue(node: CardNode): string | undefined {
  return node.type === 'hero' ? node.value : undefined;
}

test('the fee hero is the issuer annual fee, not a bonus or a statement credit', () => {
  let seed = 1;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 40; i++) {
    const bonus = Math.round(25 + next() * 900);
    const fee = i % 5 === 0 ? 0 : Math.round(95 + next() * 700);
    const page = fee === 0
      ? `$${bonus} bonus categories. $0 annual fee. Annual fee $0. Earn a $${bonus} bonus.`
      : `The annual fee for the Sample Card is $${fee}. Additional Cards have a $0 annual fee. A welcome bonus is a $${bonus} statement credit.`;
    assert.equal(annualFeeNear(page), fee);
    const shown = fee === 0 ? '$0' : `$${fee}`;
    const card = citeFeeNode('What is the Citi Double Cash annual fee in US dollars?', [{
      title: 'Citi Double Cash',
      url: 'https://www.citi.com/credit-cards/citi-double-cash-credit-card',
      snippet: `Annual fee ${shown}`,
      content: `Annual fee ${shown}. Redeem 10,000 points for a $${bonus} statement credit.`,
      domain: 'citi.com',
      engines: ['web'],
    }], { type: 'hero', value: `$${bonus}`, label: 'Annual fee', caption: 'No annual fee' });
    assert.equal(heroValue(card), shown);
  }
});
