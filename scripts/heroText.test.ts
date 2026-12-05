import assert from 'node:assert/strict';
import { test } from 'node:test';
import { moneyText } from '../server/askedTerm.ts';
import { agreeCard } from '../server/heroText.ts';
import type { CardNode } from '../shared/card.ts';

function dollars(text: string): number[] {
  return [...text.matchAll(/\$\s?(\d{1,3}(?:,\d{3})?(?:\.\d{2})?)/g)]
    .map((match) => Number(match[1]!.replace(/,/g, '')))
    .filter((amount) => Number.isFinite(amount));
}

function same(amount: number, value: number): boolean {
  return Math.round(amount * 100) === Math.round(value * 100);
}

test('answer text reuses the hero number', () => {
  let seed = 1;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 50; i++) {
    const hero = Math.round((1 + next() * 900) * 100) / 100;
    let other = hero;
    while (same(other, hero)) other = Math.round(next() * 200000) / 100;
    const retail = Math.round(next() * 150000) / 100;
    const card = agreeCard([
      { type: 'hero', value: moneyText(hero), label: 'Annual fee' },
      { type: 'text', text: `${moneyText(other)}.` },
      { type: 'tile', label: 'Best Buy, new', value: moneyText(retail), sub: 'Current price' },
    ]);
    const text = card.find((node) => node.type === 'text');
    const tile = card.find((node) => node.type === 'tile');
    assert.equal(text?.type === 'text' && text.text, `${moneyText(hero)}.`);
    assert.ok(text?.type === 'text' && dollars(text.text).every((value) => same(value, hero)));
    assert.equal(tile?.type === 'tile' && tile.value, moneyText(retail));
  }
});

test('text that already states the hero number stays', () => {
  const card = agreeCard([
    { type: 'hero', value: '$325', label: 'Annual fee' },
    { type: 'text', text: 'The annual fee is $325.' },
  ]);
  assert.equal(card[1]?.type === 'text' && card[1].text, 'The annual fee is $325.');
});

test('two figures in one line drop to the hero sentence', () => {
  const card = agreeCard([
    { type: 'hero', value: '$325', label: 'Annual fee' },
    { type: 'text', text: 'The annual fee is $325, or $0.' },
  ]);
  assert.equal(card[1]?.type === 'text' && card[1].text, '$325.');
});

test('a launch sentence that already uses the hero price stays beside its retailer tile', () => {
  const nodes: CardNode[] = [{
    type: 'stack',
    children: [
      { type: 'hero', value: '$799.99', label: 'Launch price' },
      { type: 'text', text: 'Samsung no longer sells the Galaxy S25 new. Launch price was $799.99.' },
      { type: 'tile', label: 'Best Buy, new', value: '$699.99', sub: 'Current price' },
    ],
  }];
  const card = agreeCard(nodes);
  assert.equal(JSON.stringify(card), JSON.stringify(nodes));
});
