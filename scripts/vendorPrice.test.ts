import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CardNode } from '../shared/card.ts';
import { compareSideQueries, compareSides, vendorPricingQueries } from '../server/patterns.ts';
import { groundVendorPrices, isVendorRow, leadVendorRows, pickPlan, plansForVendor, priceAggregator } from '../server/vendorPrice.ts';
import type { SearchResult } from '../shared/types.ts';

const row = (partial: Pick<SearchResult, 'title' | 'url' | 'snippet' | 'domain'> & { content?: string }): SearchResult => ({
  engines: ['web'],
  ...partial,
});

test('a price compare searches each vendor, not one side plus a bare name', () => {
  assert.deepEqual(compareSides('Notion vs Coda pricing for a 5-person team'), ['Notion', 'Coda']);
  assert.deepEqual(compareSideQueries('Notion vs Coda pricing for a 5-person team'), ['Coda pricing', 'Notion pricing']);
  assert.deepEqual(compareSides('Linear vs Jira cost for a 10-person team'), ['Linear', 'Jira']);
  assert.deepEqual(compareSideQueries('Zoom Pro vs Google Meet for a small team'), ['Google Meet pricing', 'Zoom Pro pricing']);
});

test('a single product and a cheapest-of ask each get one pricing lookup', () => {
  assert.deepEqual(vendorPricingQueries('Slack Pro price per user per month'), ['Slack Pro pricing']);
  assert.deepEqual(vendorPricingQueries('Figma Professional price per editor'), ['Figma Professional pricing']);
  assert.deepEqual(vendorPricingQueries('Google Workspace Business Standard price'), ['Google Workspace Business Standard pricing']);
  assert.deepEqual(vendorPricingQueries('cheapest CRM for a 3-person startup'), ['CRM pricing']);
  assert.deepEqual(vendorPricingQueries('Notion vs Coda pricing for a 5-person team'), []);
});

test('a roundup that mentions the product is not the vendor page', () => {
  assert.equal(isVendorRow('Jira', { title: 'Jira pricing compared', url: 'https://monday.com/blog/jira-pricing', domain: 'monday.com' }), false);
  assert.equal(isVendorRow('Jira', { title: 'Jira Pricing', url: 'https://www.atlassian.com/software/jira/pricing', domain: 'atlassian.com' }), true);
  assert.equal(isVendorRow('Notion', { title: 'Notion Pricing', url: 'https://www.notion.so/pricing', domain: 'notion.so' }), true);
});

test('a comparison site ranks behind the vendor page', () => {
  assert.equal(priceAggregator('getpricepulse.com'), true);
  assert.equal(priceAggregator('notion.so'), false);
  const ordered = leadVendorRows('Notion vs Coda pricing for a 5-person team', [
    row({ title: 'Notion vs Coda cost', url: 'https://getpricepulse.com/notion-coda', snippet: 'Notion is $100.', domain: 'getpricepulse.com' }),
    row({ title: 'Notion Pricing', url: 'https://www.notion.so/pricing', snippet: 'Plus is $10 per member / month.', domain: 'notion.so' }),
  ]);
  assert.equal(ordered[0]?.domain, 'notion.so');
});

test('tiles take the same paid tier from each vendor page and name it', () => {
  const results = [
    row({ title: 'Notion vs Coda', url: 'https://getpricepulse.com/n', snippet: 'Notion costs $100 and Coda costs $125 for five people.', domain: 'getpricepulse.com' }),
    row({ title: 'Notion Pricing', url: 'https://www.notion.so/pricing', snippet: 'Free is $0. Plus is $10 per member / month. Business is $20 per member / month.', domain: 'notion.so' }),
    row({ title: 'Coda Pricing', url: 'https://coda.io/pricing', snippet: 'Pro is $12 per user per month. Team is $30 per user per month.', domain: 'coda.io' }),
  ];
  const nodes = new Map<number, CardNode>([
    [0, { type: 'tile', label: 'Notion', value: '$100', source: 1 }],
    [1, { type: 'tile', label: 'Coda', value: '$125', source: 1 }],
    [2, { type: 'text', text: 'Notion is cheaper at $100 than Coda at $125.' }],
  ]);
  const patches = groundVendorPrices('Notion vs Coda pricing for a 5-person team', results, nodes);
  const byIndex = new Map(patches?.map((patch) => [patch.index, patch.node]));
  const notion = byIndex.get(0);
  const coda = byIndex.get(1);
  assert.equal(notion?.type, 'tile');
  assert.equal(coda?.type, 'tile');
  if (notion?.type !== 'tile' || coda?.type !== 'tile') return;
  assert.equal(notion.value, '$20');
  assert.match(notion.sub ?? '', /Business/);
  assert.equal(notion.source, 2);
  assert.equal(coda.value, '$30');
  assert.match(coda.sub ?? '', /Team/);
  assert.equal(coda.source, 3);
  const text = byIndex.get(2);
  assert.equal(text?.type, 'text');
  if (text?.type !== 'text') return;
  assert.doesNotMatch(text.text, /\$100|\$125/);
});

test('a paid plan is not described as free', () => {
  const results = [
    row({
      title: 'Jira Pricing',
      url: 'https://www.atlassian.com/software/jira/pricing',
      snippet: 'Free for up to 10 users. Standard is $8 per user per month.',
      domain: 'atlassian.com',
    }),
  ];
  const found = plansForVendor('Jira', results);
  const picked = pickPlan('Linear vs Jira cost for a 10-person team', 'Jira', found);
  assert.equal(picked?.plan, 'Standard');
  assert.equal(picked?.amount, 8);
  assert.equal(picked?.tier, 'paid');
  const nodes = new Map<number, CardNode>([
    [0, { type: 'text', text: 'Jira Standard is free for up to 10 users.' }],
  ]);
  const patches = groundVendorPrices('Linear vs Jira cost for a 10-person team', results, nodes);
  const text = patches?.find((patch) => patch.index === 0)?.node;
  assert.equal(text?.type, 'text');
  if (text?.type !== 'text') return;
  assert.match(text.text, /Free plan is free for up to 10 users/);
  assert.match(text.text, /Standard is \$8/);
  assert.doesNotMatch(text.text, /Standard is free/i);
});

test('a free value stays only on the plan the source names', () => {
  const results = [
    row({
      title: 'Example Pricing',
      url: 'https://example.com/pricing',
      snippet: 'Standard is $12 per user per month.',
      domain: 'example.com',
    }),
  ];
  const nodes = new Map<number, CardNode>([
    [0, { type: 'text', text: 'Standard is free for up to 10 users.' }],
  ]);
  const patches = groundVendorPrices('Example cost for a 10-person team', results, nodes);
  const text = patches?.find((patch) => patch.index === 0)?.node;
  assert.equal(text?.type, 'text');
  if (text?.type !== 'text') return;
  assert.match(text.text, /Unverified/);
  assert.doesNotMatch(text.text, /Standard is free/i);
});

test('a plan the source calls free keeps that free value', () => {
  const results = [
    row({
      title: 'Example Pricing',
      url: 'https://example.com/pricing',
      snippet: 'The Standard plan is free for 10 users.',
      domain: 'example.com',
    }),
  ];
  const nodes = new Map<number, CardNode>([
    [0, { type: 'text', text: 'Standard is free for 10 users.' }],
  ]);
  const patches = groundVendorPrices('Example cost for a 10-person team', results, nodes);
  const text = patches?.find((patch) => patch.index === 0)?.node;
  if (text) {
    assert.equal(text.type, 'text');
    if (text.type === 'text') assert.match(text.text, /Standard is free for 10 users/);
  } else {
    const kept = nodes.get(0);
    assert.equal(kept?.type, 'text');
    if (kept?.type === 'text') assert.match(kept.text, /Standard is free for 10 users/);
  }
});

test('a price with no vendor page is unverified and is not the verdict', () => {
  const results = [
    row({ title: 'CRM prices compared', url: 'https://getpricepulse.com/crm', snippet: 'Gong is $100 per user.', domain: 'getpricepulse.com' }),
  ];
  const nodes = new Map<number, CardNode>([
    [0, { type: 'hero', value: 'Gong is the cheapest at $100.' }],
    [1, { type: 'tile', label: 'Gong', value: '$100', source: 1 }],
  ]);
  const patches = groundVendorPrices('cheapest CRM for a 3-person startup', results, nodes);
  const byIndex = new Map(patches?.map((patch) => [patch.index, patch.node]));
  const hero = byIndex.get(0);
  const tile = byIndex.get(1);
  assert.equal(hero?.type, 'hero');
  if (hero?.type === 'hero') assert.doesNotMatch(hero.value, /\$100/);
  assert.equal(tile?.type, 'tile');
  if (tile?.type === 'tile') assert.equal(tile.value, 'Unverified');
});

test('the named plan is the one the question asked for', () => {
  const results = [
    row({
      title: 'Slack Pricing',
      url: 'https://slack.com/pricing',
      snippet: 'Pro is $8.75 per user per month billed annually. Business+ is $15 per user per month.',
      domain: 'slack.com',
    }),
  ];
  const picked = pickPlan('Slack Pro price per user per month', 'Slack Pro', plansForVendor('Slack Pro', results));
  assert.equal(picked?.plan, 'Pro');
  assert.equal(picked?.amount, 8.75);
  assert.equal(picked?.domain, 'slack.com');
});
