import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AnswerCard } from '../shared/card.ts';
import { blankChip, isBlankChipFollowup } from '../shared/blankChip.ts';

const card = (body: AnswerCard['body'], title = 'iPhone 17 vs Pixel 10'): AnswerCard => ({ title, body });

test('one chip names the empty side, and a filled card has none', () => {
  const hole = card([{
    type: 'table',
    columns: ['', 'iPhone 17', 'Pixel 10'],
    rows: [['Battery life', 'Up to 30 hours [10]', '—']],
  }]);
  assert.equal(blankChip(hole), 'What is the Pixel 10 battery life?');
  const full = card([{
    type: 'table',
    columns: ['', 'iPhone 17', 'Pixel 10'],
    rows: [['Battery life', 'Up to 30 hours [10]', 'Up to 24 hours [11]']],
  }]);
  assert.equal(blankChip(full), undefined);
});

test('a missing step is the chip, and an empty card is not', () => {
  const steps = card([
    { type: 'steps', items: [{ title: 'Mix', detail: 'Stir the flour and water. [1]' }, { title: 'Fold', detail: '' }] },
  ], 'Sourdough');
  assert.equal(blankChip(steps), 'What happens during the fold step of Sourdough?');
  const told = card([
    {
      type: 'steps',
      items: [
        { title: 'Button the shirt', detail: 'Button the shirt and lay it face down. [1]' },
        { title: 'Fill out the form and mail it in [1]' },
        { title: 'Pay', detail: '' },
      ],
    },
  ], 'Passport');
  assert.equal(blankChip(told), 'What happens during the pay step of Passport?');
  const empty = card([{ type: 'tile', label: 'Weight' }], 'Scale');
  assert.equal(blankChip(empty), undefined);
});

test('the free tap is only the chip for that card', () => {
  const body = card([{
    type: 'table',
    columns: ['', 'iPhone 17', 'Pixel 10'],
    rows: [['Battery life', 'Up to 30 hours [10]', 'Not stated']],
  }]);
  const follow = (question: string) => ({
    kind: 'followup',
    question,
    original: 'iPhone 17 vs Pixel 10 battery life',
    from: 2,
    cards: [{ id: 2, title: body.title, card: body }],
  });
  assert.equal(isBlankChipFollowup(follow('What is the Pixel 10 battery life?')), true);
  assert.equal(isBlankChipFollowup(follow('What is the weather?')), false);
  assert.equal(isBlankChipFollowup({ kind: 'search', query: 'What is the Pixel 10 battery life?' }), false);
});
