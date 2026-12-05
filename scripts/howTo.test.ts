import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AnswerCard, CardNode } from '../shared/card.ts';
import { citedNumbers } from '../shared/accuracy.ts';
import { heuristicPattern } from '../server/patterns.ts';
import { howSources, howToFallback, isHowToAsk, shapeHowTo, type HowSource } from '../server/howTo.ts';

const tire = `1. Park on level ground and set the parking brake.
2. Loosen the lug nuts before you jack the car up.
3. Jack the car up and swap the flat tire.`;

const passport = `1. Fill out Form DS-82 online or by hand.
2. Submit the form by mail with your most recent passport.
3. Pay the application fee with a check.`;

function source(n: number, domain: string, text: string, url = `https://${domain}/steps`): HowSource {
  return { n, url, domain, text };
}

function card(query: string, body: CardNode[]): AnswerCard {
  return { title: query, body };
}

test('a how-to is the class of question, and a measurement is not', () => {
  assert.equal(isHowToAsk('how to change a tire'), true);
  assert.equal(isHowToAsk('How do I renew a passport by mail?'), true);
  assert.equal(isHowToAsk('how do you fold a shirt'), true);
  assert.equal(isHowToAsk('steps to replace a faucet'), true);
  assert.equal(isHowToAsk('what are the steps to hang a picture'), true);
  assert.equal(isHowToAsk('banana bread recipe'), true);
  assert.equal(isHowToAsk('How tall is Mount Everest?'), false);
  assert.equal(isHowToAsk('how much does a passport cost'), false);
  assert.equal(isHowToAsk('how many people live in Tokyo'), false);
  assert.equal(isHowToAsk('how does a zipper work'), false);
  assert.equal(isHowToAsk('how does photosynthesis work'), false);
  assert.equal(isHowToAsk('Who is Marie Curie?'), false);
  assert.equal(isHowToAsk('how to read a json file in python'), false);
  assert.equal(heuristicPattern('how do you fold a shirt'), 'steps');
  assert.equal(heuristicPattern('how to tie a tie'), 'steps');
  assert.equal(heuristicPattern('how does photosynthesis work'), 'explainer');
  assert.notEqual(heuristicPattern('How tall is Mount Everest?'), 'steps');
});

test('an essay how-to becomes numbered steps cited from the source that states them', () => {
  const sources = [
    source(1, 'randomblog.example', 'Tires are round. Shops sell them.'),
    source(2, 'travel.state.gov', passport),
  ];
  const essay: CardNode[] = [
    { type: 'text', text: 'Renewing a passport by mail is a form you send in. The fee is separate and you should check it.' },
    { type: 'list', style: 'bullet', items: [{ text: 'There are a few things to know.' }] },
  ];
  const body = shapeHowTo('How do I renew a passport by mail?', essay, sources);
  assert.ok(body);
  const steps = body!.find((node) => node.type === 'steps');
  assert.equal(steps?.type, 'steps');
  if (steps?.type !== 'steps') return;
  assert.ok(steps.items.length >= 3);
  const titles = steps.items.map((step) => `${step.title} ${step.detail ?? ''}`.replace(/\s*\[\d+\]/g, ''));
  assert.match(titles[0] ?? '', /Fill out Form DS-82 online or by hand/);
  assert.match(titles[1] ?? '', /Submit the form by mail/);
  assert.match(titles[2] ?? '', /Pay the application fee with a check/);
  assert.match(steps.items[0]?.detail ?? steps.items[0]?.title ?? '', /\[2\]/);
  assert.doesNotMatch(JSON.stringify(steps), /randomblog|Tires are round/);
  assert.equal(body!.some((node) => node.type === 'text'), false);
  const cites = body!.find((node) => node.type === 'citations');
  assert.deepEqual(cites?.type === 'citations' ? cites.refs : [], [2]);
  const results = sources.map((row) => ({ url: row.url, title: row.domain, snippet: row.text, domain: row.domain, engines: ['web'] }));
  const score = citedNumbers(card('passport', body!));
  assert.deepEqual(score, [2]);
  assert.ok(results[score[0]! - 1]?.url);
  assert.match(results[1]!.snippet, /Form DS-82/);
});

test('a different how-to uses its own source, not another procedure', () => {
  const sources = [
    source(1, 'travel.state.gov', passport),
    source(2, 'nhtsa.gov', tire),
  ];
  const body = shapeHowTo('how to change a tire', [{ type: 'text', text: 'Here is a short essay about tires that skips the order.' }], sources);
  assert.ok(body);
  const steps = body!.find((node) => node.type === 'steps');
  assert.equal(steps?.type, 'steps');
  if (steps?.type !== 'steps') return;
  assert.match(steps.items[0]?.title ?? '', /Park on level ground/);
  assert.doesNotMatch(JSON.stringify(steps), /DS-82|passport/i);
  const cites = body!.find((node) => node.type === 'citations');
  assert.deepEqual(cites?.type === 'citations' ? cites.refs : [], [2]);
});

test('a blank step is filled from the sentence the source states, and an invented step is dropped', () => {
  const text = 'Fold the dough over itself and seal the seam. Then rest it for twenty minutes on the counter.';
  const sources = [source(1, 'kingarthur.example', text)];
  const body = shapeHowTo('how to fold dough', [
    { type: 'steps', items: [{ title: 'Fold', detail: '' }, { title: 'Rest', detail: 'Then rest it for twenty minutes on the counter.' }, { title: 'Invent a flux capacitor', detail: 'This is not in any source.' }] },
  ], sources);
  assert.ok(body);
  const steps = body!.find((node) => node.type === 'steps');
  assert.equal(steps?.type, 'steps');
  if (steps?.type !== 'steps') return;
  assert.equal(steps.items.length, 2);
  const joined = JSON.stringify(steps.items);
  assert.match(joined, /Fold the dough over itself and seal the seam/);
  assert.match(joined, /\[1\]/);
  assert.doesNotMatch(joined, /flux capacitor/);
  assert.ok(steps.items.every((step) => (step.detail ?? step.title).trim().length > 0));
});

test('a how-to with no numbered steps in the sources is left unchanged', () => {
  const sources = [source(1, 'example.com', 'A tire is a ring of rubber. Shops replace them when the tread is gone.')];
  assert.equal(shapeHowTo('how to change a tire', [{ type: 'text', text: 'Take the car to a shop.' }], sources), undefined);
  assert.equal(shapeHowTo('how to change a tire', [{ type: 'text', text: 'Take the car to a shop.' }], [source(1, 'travel.state.gov', passport)]), undefined);
  assert.equal(howToFallback('how to change a tire', [{ title: 'Tires', url: 'https://example.com/t', domain: 'example.com', snippet: 'A tire is a ring of rubber.' }]), undefined);
});

test('a measurement card is not rewritten into steps', () => {
  const sources = [source(1, 'britannica.com', `1. Park on level ground and set the parking brake. 2. Loosen the lug nuts before you jack the car up.`)];
  const nodes: CardNode[] = [{ type: 'hero', value: '8,849 m', label: 'Mount Everest' }];
  assert.equal(shapeHowTo('How tall is Mount Everest?', nodes, sources), undefined);
});

test('the fallback card is steps plus a real citation, not a paragraph', () => {
  const body = howToFallback('how do you fold a shirt', [{
    title: 'Fold a shirt',
    url: 'https://example.edu/fold',
    domain: 'example.edu',
    snippet: '1. Button the shirt and lay it face down. 2. Fold each side into the middle. 3. Fold the bottom up toward the collar.',
  }]);
  assert.ok(body);
  assert.equal(body!.some((node) => node.type === 'text'), false);
  assert.equal(body!.some((node) => node.type === 'steps'), true);
  const cites = body!.find((node) => node.type === 'citations');
  assert.deepEqual(cites?.type === 'citations' ? cites.refs : [], [1]);
  const steps = body!.find((node) => node.type === 'steps');
  assert.equal(steps?.type, 'steps');
  if (steps?.type !== 'steps') return;
  assert.equal(steps.items.length, 3);
  assert.match(`${steps.items[0]?.title} ${steps.items[0]?.detail ?? ''}`, /\[1\]/);
});

test('tiles stay on the card and page text supplies the steps', () => {
  const results = [{ title: 'Passport', url: 'https://travel.state.gov/renew', domain: 'travel.state.gov', snippet: 'Renew a passport by mail.' }];
  const sources = howSources(results, [{ n: 1, text: passport }]);
  const body = shapeHowTo('how to renew a passport', [
    { type: 'tile', label: 'Fee', value: '$130' },
    { type: 'text', text: 'Mail the form when you are ready to renew.' },
  ], sources);
  assert.ok(body);
  assert.equal(body![0]?.type, 'tile');
  assert.equal(body!.some((node) => node.type === 'steps'), true);
  assert.equal(body!.some((node) => node.type === 'text'), false);
  const cites = body!.find((node) => node.type === 'citations');
  assert.deepEqual(cites?.type === 'citations' ? cites.refs : [], [1]);
});
