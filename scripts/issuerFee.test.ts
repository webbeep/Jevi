import assert from 'node:assert/strict';
import { cardsNamed, feeAsk, filingOrWiki } from '../server/issuerCatalog';
import { annualFeeNear, citeFeeNode } from '../server/issuerFee';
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
