import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CardNode } from '../shared/card.ts';
import { GAP_MARK, keptCardNodes } from '../shared/gap.ts';
import { makerPlaybackQuery, makerSpecsUrl } from '../server/brandPrice.ts';
import { cardGaps, citeForGap, gapSearchQuery, makerPlaybackCite, markGap, phraseForLabel, settleGap } from '../server/gapFill.ts';

const table: CardNode = {
  type: 'table',
  columns: ['Factor', 'Harbor Slate', 'Northwatch 2'],
  rows: [
    ['Display', '1.34 AMOLED [2]', 'Vibrant, glanceable'],
    ['Weight', '—', '15.95 g [4]'],
    ['Price', '$179.99 [1]', '$34.99 [3]'],
  ],
};

test('a follow-up keeps cited components and adds one placeholder for the new fact', () => {
  const kept = keptCardNodes([
    { type: 'tile', label: 'Harbor Slate', value: '$179.99', source: 1 },
    { type: 'tile', label: 'Northwatch 2', value: '$34.99 [2]' },
    { type: 'actions', items: [] },
    { type: 'text', text: 'A slogan with no source.' },
  ]);
  assert.equal(kept.length, 2);
  assert.equal(kept[0]?.type === 'tile' ? kept[0].label : '', 'Harbor Slate');
  assert.equal(kept[1]?.type === 'tile' ? kept[1].value : '', '$34.99 [2]');
});

test('a blank cell is the only placeholder, and a cited price stays', () => {
  const gaps = cardGaps(new Map([[0, table]]));
  assert.deepEqual(gaps.map((gap) => gap.label), ['Weight', 'Display']);
  assert.equal(gaps[0]?.missing, true);
  const marked = gaps.reduce((node, gap) => markGap(node, gap), table);
  assert.equal(marked.type === 'table' ? marked.rows[1]?.[1] : '', GAP_MARK);
  assert.equal(marked.type === 'table' ? marked.rows[0]?.[2] : '', GAP_MARK);
  assert.equal(marked.type === 'table' ? marked.rows[2]?.[1] : '', '$179.99 [1]');
  assert.equal(marked.type === 'table' ? marked.rows[0]?.[1] : '', '1.34 AMOLED [2]');
  const settled = settleGap(table, gaps[0]!, '17.7 g [5]');
  assert.equal(settled.type === 'table' ? settled.rows[1]?.[1] : '', '17.7 g [5]');
  assert.equal(settled.type === 'table' ? settled.rows[2]?.[1] : '', '$179.99 [1]');
});

test('a measured spec is not replaced when the new text has no measurement', () => {
  const gap = {
    index: 0,
    path: [{ kind: 'cell' as const, row: 0, column: 1 }],
    label: 'Display',
    side: 'Harbor Slate',
    previous: '1.34 AMOLED',
    missing: false,
    whole: false,
  };
  const kept = settleGap(table, gap, 'Vibrant, glanceable [1]');
  assert.equal(kept.type === 'table' ? kept.rows[0]?.[1] : '', '1.34 AMOLED');
  const cited = citeForGap(gap, [{ title: 'Harbor Slate specs', snippet: 'The display is a 1.34-inch AMOLED.' }]);
  assert.equal(cited, '1.34 AMOLED [1]');
});

test('a slogan takes a number from the same clause, and the search names the missing row', () => {
  const gap = {
    index: 0,
    path: [{ kind: 'cell' as const, row: 0, column: 2 }],
    label: 'Display',
    side: 'Northwatch 2',
    previous: 'Vibrant, glanceable',
    missing: false,
    whole: false,
  };
  const cited = citeForGap(gap, [{
    title: 'Northwatch 2 specs',
    snippet: 'The Northwatch 2 has a 7-day battery and a 1.72-inch display.',
  }]);
  assert.equal(cited, '1.72-inch [1]');
  const missed = citeForGap(gap, [{
    title: 'Northwatch 2 specs',
    snippet: 'The Northwatch 2 has a 7-day battery and a glanceable display.',
  }]);
  assert.equal(missed, undefined);
  assert.match(gapSearchQuery('Harbor Slate vs Northwatch 2', [gap]), /Display/);
});

test('a versus page does not copy one side\'s measurement into the other side\'s blank', () => {
  const gap = {
    index: 0,
    path: [{ kind: 'cell' as const, row: 0, column: 2 }],
    label: 'Battery life',
    side: 'Northwatch 2',
    previous: '',
    missing: true,
    whole: false,
  };
  const copied = citeForGap(gap, [{
    title: 'Harbor Slate vs Northwatch 2',
    snippet: 'The Harbor Slate battery lasts 16 days.',
  }]);
  assert.equal(copied, undefined);
  const own = citeForGap(gap, [{
    title: 'Northwatch 2 specs',
    snippet: 'The Northwatch 2 battery lasts 7 days.',
  }]);
  assert.equal(own, '7 days [1]');
});

test('a versus cell is searched for its own side, and words in a measured row are a missing figure', () => {
  const table: CardNode = {
    type: 'table',
    columns: ['Factor', 'AirPods Pro 3', 'Sony WF-1000XM5'],
    rows: [['Battery life', 'Up to 8 hours with ANC [6]', 'Premium noise cancelling [12]']],
  };
  const gaps = cardGaps([[1, table]]);
  assert.equal(gaps.length, 1);
  assert.equal(gaps[0]?.side, 'Sony WF-1000XM5');
  assert.equal(gaps[0]?.missing, true);
  assert.equal(gapSearchQuery('Sony WF-1000XM5', gaps), 'Sony WF-1000XM5 Battery life');
  const unfilled = settleGap(table, gaps[0]!, undefined);
  assert.equal(unfilled.type === 'table' ? unfilled.rows[0]?.[2] : '', 'Not stated');
  const filled = settleGap(table, gaps[0]!, citeForGap(gaps[0]!, [{ title: 'WF-1000XM5 Specifications | Sony', snippet: 'Sony WF-1000XM5 battery life: up to 8 hours with noise cancelling on.' }]));
  assert.match(filled.type === 'table' ? filled.rows[0]?.[2] ?? '' : '', /8 hours/);
});

test('an income-limit cell takes the dollar range its clause states, thousands separator and all', () => {
  assert.equal(phraseForLabel('The Roth IRA income phase-out range for single filers is $153,000 to $168,000.', 'Income limits'), '$153,000 to $168,000');
  assert.equal(phraseForLabel('Battery 5,000 mAh, charging 45 W.', 'Battery'), '5,000 mAh');
  assert.equal(phraseForLabel('Video playback Up to 30 hours. Video playback (streamed) Up to 27 hours.', 'Rated battery life'), 'Up to 30 hours');
});

test('a life cell with no hours searches the maker page and cites only the hours that page states', () => {
  assert.equal(makerPlaybackQuery('iPhone 17'), 'iPhone 17 video playback site:apple.com');
  assert.equal(makerPlaybackQuery('Pixel 10'), 'Pixel 10 video playback site:store.google.com');
  assert.equal(makerPlaybackQuery('sourdough starter'), undefined);
  assert.equal(makerSpecsUrl('iPhone 17'), 'https://www.apple.com/iphone-17/specs/');
  assert.equal(makerSpecsUrl('Pixel 10'), 'https://store.google.com/product/pixel_10_specs?hl=en-US');
  assert.equal(makerSpecsUrl('sourdough starter'), undefined);
  const table: CardNode = {
    type: 'table',
    columns: ['Factor', 'iPhone 17', 'Pixel 10'],
    rows: [['Typical-use endurance', 'Shorter in typical use [11]', 'Lasts longer in typical use [11]'], ['Battery capacity', '3692 mAh [2]', '4970 mAh [3]']],
  };
  const gaps = cardGaps([[0, table]]);
  assert.deepEqual(gaps.map((gap) => `${gap.side}: ${gap.label}`), ['iPhone 17: Typical-use endurance', 'Pixel 10: Typical-use endurance']);
  const stated = makerPlaybackCite('iPhone 17', 'apple.com', [
    { title: 'iPhone 17 vs Pixel 10', url: 'https://www.apple.com/iphone/compare/', snippet: 'Video playback Up to 22 hours.' },
    { title: 'iPhone 17 - Technical Specifications - Apple', url: 'https://www.apple.com/iphone-17/specs/', content: 'Video playback Up to 30 hours. Video playback (streamed) Up to 27 hours.' },
  ]);
  assert.equal(stated, 'Up to 30 hours [2]');
  const missing = makerPlaybackCite('iPhone 17', 'apple.com', [
    { title: 'iPhone 17 - Technical Specifications - Apple', url: 'https://www.apple.com/iphone-17/specs/', content: 'A19 chip. 48MP camera.' },
  ]);
  assert.equal(missing, undefined);
  const roundup = makerPlaybackCite('iPhone 17', 'apple.com', [
    { title: 'iPhone 17 battery test', url: 'https://www.macrumors.com/iphone-17-battery/', content: 'Video playback Up to 30 hours.' },
  ]);
  assert.equal(roundup, undefined);
  const kept = settleGap(table, gaps[0]!, undefined);
  assert.equal(kept.type === 'table' ? kept.rows[0]?.[1] : '', 'Shorter in typical use [11]');
  const filled = settleGap(table, gaps[0]!, stated);
  assert.equal(filled.type === 'table' ? filled.rows[0]?.[1] : '', 'Up to 30 hours [2]');
});
