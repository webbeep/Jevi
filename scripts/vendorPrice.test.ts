import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CardNode } from '../shared/card.ts';
import type { SearchResult } from '../shared/types.ts';
import { isVendorUrl, softwarePriceAsk, vendorsNamed, VENDOR_PAGES } from '../server/vendorCatalog.ts';
import { citeVendorNode, plansIn, pricingExcerpt, vendorDirect, vendorPlanPatches } from '../server/vendorPrice.ts';

const JIRA_HTML = `
<script type="application/ld+json">
{"@type":"Offer","name":"Free","description":"Free forever for 10 users","price":"0","priceCurrency":"USD"}
{"@type":"Offer","name":"Standard","description":"Everything you need to get started","priceSpecification":{"@type":"UnitPriceSpecification","price":"8.48","priceCurrency":"USD"}}
</script>
<h2>Free</h2><p>Free forever for 10 users</p><div>$0</div>
<h2>Standard</h2><p>Everything you need to get started</p><div>$8.48</div><p>per user / month</p>
`;

function row(partial: Partial<SearchResult> & Pick<SearchResult, 'title' | 'url'>): SearchResult {
  return { snippet: '', domain: new URL(partial.url).hostname.replace(/^www\\./, ''), engines: ['web'], ...partial };
}

test('the catalog is products, and a price question names them', () => {
  assert.ok(VENDOR_PAGES.length >= 50);
  assert.equal(softwarePriceAsk('AAPL stock price'), false);
  assert.equal(softwarePriceAsk('iPhone 17 price'), false);
  assert.equal(softwarePriceAsk('How tall is Mount Everest?'), false);
  assert.equal(softwarePriceAsk('Slack Pro price per user per month'), true);
  assert.equal(softwarePriceAsk('cheapest CRM for a 3-person startup'), true);
  assert.equal(softwarePriceAsk('Zoom Pro vs Google Meet for a small team'), true);
  assert.deepEqual(vendorsNamed('Zoom Pro vs Google Meet for a small team').map((vendor) => vendor.id).sort(), ['meet', 'zoom']);
  assert.deepEqual(vendorsNamed('Linear vs Jira cost for a 10-person team').map((vendor) => vendor.id), ['linear', 'jira']);
  assert.equal(vendorsNamed('close the deal on a price').length, 0);
  const jira = VENDOR_PAGES.find((vendor) => vendor.id === 'jira')!;
  assert.equal(isVendorUrl('https://www.atlassian.com/software/jira/pricing', [jira]), true);
  assert.equal(isVendorUrl('https://monday.com/blog/jira-pricing', [jira]), false);
  assert.equal(isVendorUrl('https://community.atlassian.com/t5/Jira/pricing', [jira]), false);
});

test('a price question with no mapped product still searches', async () => {
  assert.equal(await vendorDirect('cheapest CRM for a 3-person startup'), undefined);
  assert.equal(await vendorDirect('How tall is Mount Everest?'), undefined);
});

test('a Jira pricing page says Free is free for 10 and Standard is paid', () => {
  const excerpt = pricingExcerpt(JIRA_HTML);
  const plans = plansIn(excerpt);
  const free = plans.find((plan) => plan.plan.toLowerCase() === 'free');
  const standard = plans.find((plan) => plan.plan.toLowerCase() === 'standard');
  assert.equal(free?.amount, 0);
  assert.equal(free?.freeFor, '10 users');
  assert.equal(standard?.amount, 8.48);
  assert.equal(standard?.freeFor, undefined);
});

test('a third-party Jira price is replaced by the vendor page', () => {
  const excerpt = pricingExcerpt(JIRA_HTML);
  const query = 'Linear vs Jira cost for a 10-person team';
  const results: SearchResult[] = [
    row({ title: 'Jira pricing', url: 'https://www.atlassian.com/software/jira/pricing', content: excerpt, snippet: excerpt }),
    row({ title: 'Jira pricing', url: 'https://monday.com/blog/jira-pricing', snippet: 'Jira Standard is $9.70' }),
  ];
  const tile: CardNode = { type: 'tile', label: 'Jira Standard', value: '$9.70', sub: 'per user', source: 2 };
  const cited = citeVendorNode(query, results, tile);
  assert.equal(cited.type, 'tile');
  if (cited.type !== 'tile') return;
  const shown = new Map<number, CardNode>([[0, cited]]);
  const patches = vendorPlanPatches(query, results, shown);
  assert.equal(cited.source, 1);
  assert.equal(cited.value, '$8.48');
  assert.equal(/free/i.test(`${cited.value} ${cited.sub ?? ''}`), false);
  const extra = JSON.stringify(patches);
  assert.match(extra, /Jira Free/);
  assert.match(extra, /Free for 10 users/);
  assert.match(extra, /"source":1/);
});

test('a Zoom price on a comparison site cites zoom.us when that page is a source', () => {
  const query = 'Zoom Pro vs Google Meet for a small team';
  const results: SearchResult[] = [
    row({ title: 'Zoom pricing', url: 'https://zoom.us/pricing', content: 'Pro — $14.16 per user / month', snippet: 'Pro — $14.16' }),
    row({ title: 'Google Workspace pricing', url: 'https://workspace.google.com/pricing', content: 'Business Standard — $14 per user / month', snippet: 'Business Standard — $14' }),
    row({ title: 'Zoom vs Meet', url: 'https://rightconf.io/zoom-pricing', snippet: 'Zoom Pro is $14.16' }),
  ];
  const tile: CardNode = { type: 'tile', label: 'Zoom Workplace Pro', value: '$14.16', sub: 'Per user/month', source: 3 };
  const cited = citeVendorNode(query, results, tile);
  assert.equal(cited.type, 'tile');
  if (cited.type !== 'tile') return;
  assert.equal(cited.source, 1);
  assert.equal(results[cited.source - 1]?.url, 'https://zoom.us/pricing');
});
