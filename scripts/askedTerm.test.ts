import assert from 'node:assert/strict';
import { askedPrice, askedTerm, citeAskedNode, fitAskedNodes, perMonth, pickRate, ratesIn, statedRateLines } from '../server/askedTerm';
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

assert.equal(askedPrice('iPhone 16 Pro 128GB unlocked starting price'), false);

const notionParts = fitAskedNodes(notion, [row(lines)], [
  { type: 'hero', value: '$12', label: 'Plus', caption: 'per member / month' },
  { type: 'tile', label: 'Yearly', value: '$10', sub: 'billed annually' },
]);
assert.equal(notionParts[0]?.type === 'hero' && notionParts[0].value, '$12');
assert.equal(notionParts[1]?.type === 'stack' && notionParts[1].children.length === 0, true);

const githubHero = fitAskedNodes('What is the GitHub Team price per user per month?', [row('Team billed monthly $4 per user / month\nEnterprise billed monthly $21 per user / month')], [
  { type: 'hero', value: '$21', label: 'per user / mo' },
  { type: 'tile', label: 'first-year', value: '$4' },
]);
assert.equal(githubHero[0]?.type === 'hero' && githubHero[0].value, '$4');
assert.equal(githubHero[1]?.type === 'stack' && githubHero[1].children.length === 0, true);

const figma = fitAskedNodes('Figma Professional per full seat per month', [row('Professional billed annually $16 per full seat / month')], [
  { type: 'hero', value: '$16', caption: 'Billed annually' },
  { type: 'tile', label: 'Monthly', value: '$20' },
]);
assert.equal(figma[0]?.type === 'hero' && figma[0].value, '$20');
assert.equal(figma[0]?.type === 'hero' && figma[0].caption, 'Billed annually, $16');
assert.equal(figma[1]?.type === 'tile' && figma[1].value, '$20');

const ghPage = '"heading":"Team","displayPrice":"$4 USD per user/month" "heading":"Enterprise","displayPrice":"$21 USD per user/month"';
const ghLines = await statedRateLines('github', ghPage);
assert.equal(pickRate(askedTerm('GitHub Team per user per month'), ratesIn(ghLines)), 4);

const figmaPage = 'Professional Monthly Annual Full seat $16 /mo';
const figmaLines = await statedRateLines('figma', figmaPage);
assert.match(figmaLines, /Professional billed monthly \$20/);
assert.match(figmaLines, /Professional billed annually \$16/);
assert.equal(pickRate(askedTerm('What is the Figma Professional price per full seat per month?'), ratesIn(figmaLines)), 20);
assert.equal(pickRate(askedTerm('What is the Figma Professional price?'), ratesIn(figmaLines)), 20);
assert.equal(pickRate({ plan: 'Professional', period: 'year' }, ratesIn(figmaLines)), 16);

const spotifyPage = 'Try 3 months of Premium Individual for $0 $12.99 / month after. Premium Duo $18.99 / month. Premium Family $21.99 / month.';
const spotify = await statedRateLines('spotify', spotifyPage);
assert.equal(pickRate(askedTerm('What is the Spotify Premium individual price per month in the US?'), ratesIn(spotify)), 12.99);
assert.equal(pickRate(askedTerm('What is the Spotify Family plan price per month in the US?'), ratesIn(spotify)), 21.99);
assert.equal(ratesIn(spotify).some((rate) => rate.amount === 0), false);

const netflixPage = 'Standard with ads : $8.99 / month. Standard : $19.99 / month. Premium : $26.99 / month.';
const netflix = await statedRateLines('netflix', netflixPage);
assert.equal(pickRate(askedTerm('What is the Netflix Standard plan price per month in the US?'), ratesIn(netflix)), 19.99);
assert.equal(pickRate(askedTerm('What is the Netflix Premium plan price per month in the US?'), ratesIn(netflix)), 26.99);

const huluPage = '"slug":"hulu","ctaText":"$12.49 / MONTH","targetDisplayName":"Hulu (With Ads)"}{"slug":"no-ad","ctaText":"$21.49 / month" Sports Add-on $9.99';
const hulu = await statedRateLines('hulu', huluPage);
assert.equal(pickRate(askedTerm('What is the Hulu with ads price per month in the US?'), ratesIn(hulu)), 12.49);
assert.equal(pickRate(askedTerm('What is the Hulu price per month in the US?'), ratesIn(hulu)), 12.49);

const youtube = await statedRateLines('youtube', '{"text":"Individual"}],"subtitle":{"runs":[{"text":"1-month trial for $0"},{"text":" • Then "},{"text":"$15.99/month"}]}}{"text":"Family"}],"subtitle":{"runs":[{"text":"Then "},{"text":"$26.99/month"}]}}');
assert.equal(pickRate(askedTerm('What is the YouTube Premium individual price per month in the US?'), ratesIn(youtube)), 15.99);
assert.equal(pickRate(askedTerm('What is the YouTube Family plan price per month in the US?'), ratesIn(youtube)), 26.99);

console.log('asked term ok');
