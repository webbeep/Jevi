import assert from 'node:assert/strict';
import { test } from 'node:test';
import { citedFigure } from '../shared/citedFigure.ts';
import type { AnswerCard } from '../shared/card.ts';

const citations = { type: 'citations' as const, refs: [1, 2] };

test('the lead figure is the one the card already cites', () => {
  const height: AnswerCard = {
    title: 'Mount Everest',
    body: [
      { type: 'hero', value: '8,849', unit: 'm', label: 'Height' },
      { type: 'text', text: 'The summit is 8,849 m above sea level. [1]' },
      citations,
    ],
  };
  assert.equal(citedFigure(height), '8,849 m');

  const price: AnswerCard = {
    title: 'Amazon Prime',
    body: [
      { type: 'tile', label: 'Amazon Prime monthly', value: '$14.99', source: 3 },
      { type: 'text', text: 'A model number like Pixel 10 is not the price.' },
      citations,
    ],
  };
  assert.equal(citedFigure(price), '$14.99');

  const prose: AnswerCard = {
    title: 'Sales tax on sneakers',
    body: [{ type: 'text', text: 'The combined rate is 8.875%. [2]' }],
  };
  assert.equal(citedFigure(prose), '8.875%');

  const hours: AnswerCard = {
    title: 'iPhone 17 vs Pixel 10 battery life',
    body: [{ type: 'text', text: 'Rated battery life is Up to 30 hours. [4]' }, citations],
  };
  assert.equal(citedFigure(hours), 'Up to 30 hours');

  const range: AnswerCard = {
    title: 'Warming',
    body: [{ type: 'text', text: 'The likely range is 2.1–3.5°C. [1]' }],
  };
  assert.equal(citedFigure(range), '2.1–3.5°C');
});

test('a name with a digit is not a figure, and an uncited card contributes none', () => {
  const named: AnswerCard = {
    title: 'iPhone 17',
    body: [
      { type: 'heading', text: 'iPhone 17' },
      { type: 'text', text: 'Apple’s newest phone. [1]' },
      citations,
    ],
  };
  assert.equal(citedFigure(named), undefined);

  const bare: AnswerCard = {
    title: 'A number with no source',
    body: [{ type: 'hero', value: '8,849', unit: 'm' }],
  };
  assert.equal(citedFigure(bare), undefined);
});

test('a cited price on a plan and a live quote use the figure on that card', () => {
  const plan: AnswerCard = {
    title: 'Slack Pro',
    body: [
      {
        type: 'pricing',
        seats: 5,
        billing: 'monthly',
        plans: [{ name: 'Pro', prices: [{ amount: 8.75, currency: 'USD', unit: 'seat', period: 'month', billing: 'monthly', sourceUrl: 'https://slack.com/pricing' }] }],
      },
    ],
  };
  assert.equal(citedFigure(plan), '$8.75');

  const quote: AnswerCard = {
    title: 'NVIDIA',
    body: [
      {
        type: 'ticker',
        symbol: 'NVDA',
        name: 'NVIDIA',
        kind: 'stock',
        currency: 'USD',
        feed: 'quote',
        series: { range: '1D', points: [[0, 100]], base: 100, price: 138.81, at: '2026-12-05T00:00:00Z' },
      },
      citations,
    ],
  };
  assert.equal(citedFigure(quote), '$138.81');
});
