import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { askedTerm, billingTermLines, fitAskedNodes, moneyText, pickRate, ratesIn } from '../server/askedTerm.ts';
import type { CardNode } from '../shared/card.ts';
import type { SearchResult } from '../shared/types.ts';

function same(amount: number, value: number): boolean {
  return Math.round(amount * 100) === Math.round(value * 100);
}

function row(content: string): SearchResult {
  return { title: 'Pricing', url: 'https://example.com/pricing', snippet: content, content, domain: 'example.com', engines: ['web'] };
}

function heroOf(nodes: readonly CardNode[]): Extract<CardNode, { type: 'hero' }> | undefined {
  for (const node of nodes) {
    if (node.type === 'hero') return node;
    if (node.type === 'stack' || node.type === 'grid' || node.type === 'section' || node.type === 'scroller') {
      const found = heroOf(node.children);
      if (found) return found;
    }
  }
  return undefined;
}

test('a question that names no billing term leads with the monthly price and captions the annual price', () => {
  let seed = 1;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const plans = ['Starter', 'Pro', 'Individual', 'Team', 'Plus', 'Premium'];
  for (let i = 0; i < 40; i++) {
    const plan = plans[i % plans.length]!;
    const other = plans[(i + 3) % plans.length]!;
    const monthly = Math.round((6 + next() * 40) * 100) / 100;
    let annual = Math.round(monthly * (0.65 + next() * 0.2) * 100) / 100;
    if (same(annual, monthly)) annual = Math.round((monthly - 1) * 100) / 100;
    const otherMonthly = Math.round((monthly + 4 + next() * 12) * 100) / 100;
    const shown = (amount: number) => amount.toFixed(2);
    const page = `${plan} $${shown(annual)} per user, per month billed annually. $${shown(monthly)} billed monthly. ${other} $${shown(otherMonthly)} per user, per month billed annually. $${shown(otherMonthly + 3)} billed monthly.`;
    const lines = billingTermLines(page);
    const rates = ratesIn(lines);
    const query = `What is the ${plan} price?`;
    const amount = pickRate(askedTerm(query), rates);
    assert.equal(amount, monthly);
    const card = fitAskedNodes(query, [row(lines)], [
      { type: 'hero', value: moneyText(annual), label: plan },
      { type: 'text', text: `It is ${moneyText(annual)} or ${moneyText(otherMonthly)}.` },
      { type: 'tile', label: other, value: moneyText(otherMonthly) },
    ]);
    const hero = heroOf(card);
    const text = card.find((node) => node.type === 'text');
    assert.equal(hero?.value, moneyText(monthly));
    assert.equal(hero?.caption, `Billed annually, ${moneyText(annual)}`);
    assert.equal(text?.type === 'text' && text.text, `${moneyText(monthly)}.`);
    assert.equal(JSON.stringify(card).includes(other), false);
  }
});

test('the asked plan is not the next plan on the page', () => {
  const page = [
    '"entryTitle":"PWM Pricing - Families USD - Treatment","priceAnnual":"$4.99","priceMonthly":"$6.99"',
    '"entryTitle":"PWM Pricing - Individual CAD - Treatment","priceAnnual":"$3.49","priceMonthly":"$5.49"',
    '"entryTitle":"PWM Pricing - Individual USD - Treatment","priceAnnual":"$2.99","postPriceDetailsAnnual":"Get an additional 25% for the first 12 months.","slashPriceAnnual":"$3.99","priceMonthly":"$4.99"',
  ].join('');
  const lines = billingTermLines(page);
  const query = 'What is the 1Password Individual price in the US?';
  assert.equal(pickRate(askedTerm(query), ratesIn(lines)), 4.99);
  assert.match(lines, /Individual billed annually \$3\.99/);
  assert.equal(lines.includes('6.99'), false);
  assert.equal(lines.includes('5.49'), false);
  assert.equal(lines.includes('2.99'), false);
});

test('a page that only states the annual price is not labeled monthly', () => {
  const page = 'Starter $ 8 /month per member, billed yearly. Business $ 20 /month per member, billed yearly.';
  const lines = billingTermLines(page);
  assert.match(lines, /Starter billed annually \$8/);
  assert.equal(lines.includes('billed monthly'), false);
  assert.equal(pickRate(askedTerm('What is the Starter price?'), ratesIn(lines)), undefined);
  const asana = 'Starter $10.99 Per user, per month billed annually. $13.49 billed monthly. Advanced $24.99 Per user, per month billed annually. $30.49 billed monthly.';
  const asanaLines = billingTermLines(asana);
  assert.equal(pickRate(askedTerm('What is the Starter price?'), ratesIn(asanaLines)), 13.49);
  assert.match(asanaLines, /Starter billed annually \$10\.99/);
  assert.equal(asanaLines.includes('30.49'), false);
});

test('saved pricing pages keep the monthly rate for the named plan', { skip: !existsSync('/tmp/w/saas/asana.html') }, () => {
  const asana = readFileSync('/tmp/w/saas/asana.html', 'utf8');
  const asanaLines = billingTermLines(asana);
  assert.equal(pickRate(askedTerm('What is the Asana Starter price?'), ratesIn(asanaLines)), 13.49);
  assert.match(asanaLines, /Starter billed annually \$10\.99/);
  const password = readFileSync('/tmp/w/saas/onepassword.html', 'utf8');
  const passwordLines = billingTermLines(password);
  assert.equal(pickRate(askedTerm('What is the 1Password Individual price in the US?'), ratesIn(passwordLines)), 4.99);
  const miro = readFileSync('/tmp/w/saas/miro.html', 'utf8');
  const miroLines = billingTermLines(miro);
  assert.equal(pickRate(askedTerm('What is the Miro Starter price?'), ratesIn(miroLines)), undefined);
  assert.match(miroLines, /Starter billed annually \$8/);
});
