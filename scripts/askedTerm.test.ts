import assert from 'node:assert/strict';
import { askedPrice, askedTerm, citeAskedNode, perMonth, pickRate, ratesIn, statedRateLines } from '../server/askedTerm';
import type { SearchResult } from '../shared/types';

const notion = 'What is the Notion Plus price per member per month when billed monthly?';
assert.deepEqual(askedTerm(notion), { period: 'month', plan: 'Plus', ads: undefined });
assert.equal(askedPrice(notion), true);
assert.equal(askedPrice('What is the Chase Sapphire Preferred annual fee in US dollars?'), false);
assert.equal(askedTerm('What is the Disney+ monthly price in the US with ads?').ads, 'with');

assert.equal(perMonth(16990), 14.16);
assert.equal(perMonth(12000), 10);

const catalog = '"plus":{"USD":{"month":{"external_id":"plus_monthly","product":"plus","billing_interval":"month","currency":"USD","unit_amount":1200,"state":"current"},"year":{"external_id":"plus_yearly","product":"plus","billing_interval":"year","currency":"USD","unit_amount":12000,"state":"current"}}}';
const lines = await statedRateLines('notion', catalog);
assert.match(lines, /Plus billed monthly \$12/);
assert.match(lines, /Plus billed annually \$10/);
const rates = ratesIn(lines);
assert.equal(pickRate(askedTerm(notion), rates), 12);
assert.equal(pickRate(askedTerm('Figma Professional per full seat per month'), ratesIn('Professional billed annually $16 per full seat / month\nProfessional — $16 — per user / month')), undefined);
assert.equal(pickRate(askedTerm('Zoom Workplace Pro per user per month'), ratesIn('Pro billed monthly $16.99 per user / month\nPro billed annually $14.16 per user / month')), 16.99);
const disney = await statedRateLines('disney', 'Disney+ (With Ads), Hulu (With Ads). Bundle for the price of $44.99/month. Disney+ (With Ads) for the price of $12.49/month. Disney+ (No Ads*) for the price of $21.49/month.');
assert.match(disney, /With Ads\) billed monthly \$12\.49/);
assert.equal(pickRate(askedTerm('What is the Disney+ monthly price in the US with ads?'), ratesIn(disney)), 12.49);

const row = (content: string): SearchResult => ({ title: 'GitHub pricing', url: 'https://github.com/pricing', snippet: content, content, domain: 'github.com', engines: ['web'] });
const github = 'Team — $4 — per user / month';
const card = citeAskedNode('What is the GitHub Team price per user per month?', [row(github)], {
  type: 'stack',
  children: [
    { type: 'hero', value: '$4', label: 'GitHub Team' },
    {
      type: 'grid',
      cols: 2,
      children: [
        { type: 'tile', label: 'Free', value: '$4' },
        { type: 'tile', label: 'Team', value: '$4' },
        { type: 'tile', label: 'Unlimited', value: '$4' },
        { type: 'tile', label: 'Enterprise', value: '$4' },
      ],
    },
  ],
});
assert.equal(card.type, 'stack');
if (card.type === 'stack') {
  const grid = card.children.find((child) => child.type === 'grid');
  assert.ok(grid && grid.type === 'grid');
  if (grid && grid.type === 'grid') {
    assert.deepEqual(grid.children.map((child) => child.type === 'tile' ? child.label : child.type), ['Team']);
  }
}

const notionCard = citeAskedNode(notion, [row(lines)], {
  type: 'stack',
  children: [
    { type: 'hero', value: '$10', label: 'Plus' },
    { type: 'text', text: "Notion's Plus plan is listed at $10 per user / month." },
  ],
});
if (notionCard.type === 'stack') {
  const hero = notionCard.children.find((child) => child.type === 'hero');
  const text = notionCard.children.find((child) => child.type === 'text');
  assert.equal(hero && hero.type === 'hero' && hero.value, '$12');
  assert.equal(text && text.type === 'text' && text.text.startsWith('$12'), true);
  assert.equal(text && text.type === 'text' && text.text.includes('$10'), false);
}

console.log('asked term ok');
