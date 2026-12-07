import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AnswerCard, CardNode } from '../shared/card.ts';
import { scoreCard } from '../shared/accuracy.ts';
import { withinSources } from '../shared/shells.ts';
import { weeklyCohorts } from '../server/auth/retention.ts';
import { dropFalsePlace, personSubtitle, publicChoices, resolveEntity } from '../server/entity.ts';
import { accepts, productPhotoOk, targetFor } from '../server/imageGate.ts';
import { withoutWrongProductPhoto } from '../server/rowImages.ts';
import { freshYearRange } from '../server/liveQuote.ts';
import { keepStorePrices, relabelPrices } from '../server/retailerPrice.ts';
import { buildLibrary } from '../src/library.ts';
import type { Turn } from '../src/useSession.ts';

test('a league is not a place', () => {
  assert.equal(dropFalsePlace('Based in National Basketball'), '');
  assert.equal(dropFalsePlace('Based in Harbor City'), 'Based in Harbor City');
  assert.equal(dropFalsePlace('Based in Northamptonshire'), 'Based in Northamptonshire');
  assert.equal(personSubtitle('Based in National Basketball'), '');
  assert.equal(personSubtitle('National Basketball'), '');
  assert.equal(personSubtitle('Basketball player'), 'Basketball player');
  assert.equal(personSubtitle('Based in Northamptonshire'), 'Based in Northamptonshire');
  assert.equal(publicChoices([{ name: 'Michael Jordan', descriptor: 'Based in National Basketball', query: 'Who is Michael Jordan', id: 'mj', seeds: [] }])[0]?.descriptor, '');
  const player = { title: 'Michael Jordan', url: 'https://www.nba.com/news/jordan', snippet: 'Michael Jordan played in the National Basketball Association.' };
  const other = { title: 'Michael Jordan mycologist', url: 'https://example.com/michael-jordan-mycologist', snippet: 'Michael Jordan is a mycologist based in Northamptonshire.' };
  const decision = resolveEntity('Who is Michael Jordan?', [player, other], { pattern: 'profile' });
  const descriptors = decision.kind === 'choices' ? decision.choices.map((choice) => choice.descriptor) : [];
  const location = decision.kind === 'single' ? decision.entity.location ?? '' : '';
  for (const descriptor of descriptors) assert.doesNotMatch(descriptor, /Based in National Basketball/i);
  assert.doesNotMatch(location, /National Basketball/);
  if (decision.kind === 'choices') assert.ok(descriptors.some((descriptor) => descriptor === 'Based in Northamptonshire'), descriptors.join(' | '));
});

test('a 52-week range comes from the year of bars', () => {
  const bars = Array.from({ length: 220 }, (_, i) => ({ high: 180 + (i % 5), low: 150 + (i % 5), close: 170 }));
  const range = freshYearRange(bars, 190);
  assert.equal(range.yearLow! <= 190 && range.yearLow! >= 150, true);
  assert.equal(range.yearHigh! >= 190, true);
  assert.notEqual(range.yearLow, 124.5);
  assert.deepEqual(freshYearRange([], 100), {});
});

test('a price label does not take another entity\'s photo, and a glued billing word is not the product', () => {
  assert.equal(targetFor('Education monthly', '$7.99', 'Amazon').kind, 'none');
  assert.equal(targetFor('Amazon', '$149').kind, 'none');
  const tower = {
    title: 'Amazon (company)',
    url: 'https://en.wikipedia.org/wiki/File:Amazon_Tower_I_topped_out.jpg',
    thumb: 'https://upload.wikimedia.org/wikipedia/commons/b/bc/Amazon_Tower_I_topped_out.jpg',
    source: 'wikipedia.org',
  };
  assert.equal(productPhotoOk('Amazon', tower), false);
  assert.equal(productPhotoOk('AirPods Pro 3', tower), false);
  assert.equal(accepts({ kind: 'named', entity: 'Amazon' }, tower), false);
  const eiffel = { title: 'Eiffel Tower', url: 'https://upload.wikimedia.org/wikipedia/commons/a/a8/Eiffel_Tower.jpg', thumb: 'https://upload.wikimedia.org/wikipedia/commons/a/a8/Eiffel_Tower.jpg', source: 'wikipedia.org' };
  assert.equal(productPhotoOk('Eiffel Tower', eiffel), true);
  const cell: CardNode = { type: 'tile', label: 'Amazon', value: '$149', imageSrc: tower.thumb };
  const cleared = withoutWrongProductPhoto(cell);
  assert.equal(cleared.type === 'tile' ? cleared.imageSrc : 'kept', undefined);
  const wiki = { title: 'Amazon (company)', url: 'https://en.wikipedia.org/wiki/Amazon_(company)', thumb: 'https://upload.wikimedia.org/wikipedia/commons/a/a9/Amazon_logo.svg', source: 'wikipedia.org' };
  assert.equal(accepts(targetFor('Amazon Prime'), wiki), false);
  const tile: CardNode = { type: 'tile', label: 'Education monthly', value: '$7.99', source: 1 };
  const kept = keepStorePrices(tile, [{ n: 1, text: 'Kindle Unlimited is $7.99 a month.', stated: 'Kindle Unlimited', domain: 'amazon.com' }]);
  assert.equal(kept?.type === 'tile' ? kept.label : '', 'Kindle Unlimited');
  const installment: CardNode = { type: 'tile', label: 'Monthly', value: '$41.50', sub: '6 months', source: 1 };
  const six = keepStorePrices(installment, [{ n: 1, text: 'AirPods Pro 3 $249 or $41.50/mo for 6 months.', stated: 'AirPods Pro 3', domain: 'apple.com' }]);
  assert.equal(six?.type === 'tile' ? six.label : '', 'AirPods Pro 3, 6 months');
  const other: CardNode = { type: 'tile', label: 'Education monthly', value: '$1.99', source: 2 };
  const icloud = keepStorePrices(other, [{ n: 2, text: 'The Education blog. iCloud+ is $1.99 a month.', stated: 'Education', domain: 'apple.com' }]);
  assert.equal(icloud?.type === 'tile' ? icloud.label : '', 'iCloud+');
  const plan: CardNode = { type: 'tile', label: 'Monthly plan', value: '$1.99/mo', sub: 'Apple monthly option', source: 2 };
  const named = relabelPrices(plan, [{ n: 2, text: 'The Education blog. iCloud+ is $1.99 a month.', stated: 'Education', domain: 'apple.com' }]);
  assert.equal(named.type === 'tile' ? named.label : '', 'iCloud+');
  const term: CardNode = { type: 'tile', label: 'Monthly', value: '$41.50/mo', sub: '6 months at apple.com [1]', source: 1 };
  const months = relabelPrices(term, [{ n: 1, text: 'Buy AirPods Pro 3. Or $41.50/mo for 6 months.', stated: 'Buy AirPods Pro 3', domain: 'apple.com' }]);
  assert.equal(months.type === 'tile' ? months.label : '', 'AirPods Pro 3, 6 months');
});

test('a follow-up card cites its own sources', () => {
  const card = (refs: number[]): AnswerCard => ({ title: 'Answer', body: [{ type: 'text', text: 'Paris [1].' }, { type: 'citations', refs }] });
  const search = (url: string) => ({ query: 'q', freshness: 'any' as const, results: [{ title: 'Page', url, snippet: 'Paris', domain: 'example.com', engines: ['web'] }], images: [], discussions: [], engines: [] });
  const turn = (id: number, searchId: number, url: string, refs: number[]): Turn => ({
    id,
    kind: 'search',
    question: 'q',
    searchId,
    search: search(url),
    result: { card: card(refs), followups: [], engine: 'composed', pagesRead: 1, removed: 0, ms: 1 },
    variants: {},
    version: 1,
    filling: false,
    simple: false,
    pins: [],
  });
  const library = buildLibrary([turn(1, 1, 'https://example.com/a', [1]), turn(2, 1, 'https://example.com/b', [1])]);
  const cited = library.filter((entry) => entry.citedBy.length);
  assert.equal(cited.length, 2);
  assert.equal(withinSources({ type: 'citations', refs: [30] }, 12).type === 'citations', true);
});

test('weekly cohorts count returns and wait out a young week', () => {
  const now = new Date('2026-12-05T00:00:00.000Z');
  const weeks = weeklyCohorts([
    { name: 'answer_done', created_at: '2026-10-05T00:00:00.000Z', subject_key: 'd:a', props_json: null },
    { name: 'return_visit', created_at: '2026-10-06T00:00:00.000Z', subject_key: 'd:a', props_json: '{"day":1}' },
    { name: 'return_visit', created_at: '2026-11-02T00:00:00.000Z', subject_key: 'd:a', props_json: '{"day":28}' },
    { name: 'answer_done', created_at: '2026-12-04T00:00:00.000Z', subject_key: 'd:b', props_json: null },
  ], now);
  const older = weeks.find((week) => week.size === 1 && week.d28 === 1);
  assert.ok(older);
  assert.equal(older?.d1, 1);
  const young = weeks.find((week) => week.week === '2026-11-30');
  assert.equal(young?.d1, null);
  assert.equal(young?.d28, null);
});

test('the week of 2026-11-30 opens day 1 on 2026-12-07', () => {
  const events = [
    { name: 'answer_done', created_at: '2026-12-05T05:21:10.000Z', subject_key: 'd:a', props_json: null },
    { name: 'return_visit', created_at: '2026-12-06T12:00:00.000Z', subject_key: 'd:a', props_json: '{"day":1,"cited":1}' },
    { name: 'answer_done', created_at: '2026-12-05T15:22:00.000Z', subject_key: 'd:b', props_json: null },
  ];
  const before = weeklyCohorts(events, new Date('2026-12-06T23:59:59.000Z')).find((week) => week.week === '2026-11-30');
  assert.equal(before?.size, 2);
  assert.equal(before?.d1, null);
  assert.equal(before?.d7, null);
  assert.equal(before?.d14, null);
  assert.equal(before?.d28, null);
  const day1 = weeklyCohorts(events, new Date('2026-12-07T00:00:00.000Z')).find((week) => week.week === '2026-11-30');
  assert.equal(day1?.d1, 1);
  assert.equal(day1?.d7, null);
  assert.equal(day1?.d14, null);
  assert.equal(day1?.d28, null);
  const day7 = weeklyCohorts(events, new Date('2026-12-13T00:00:00.000Z')).find((week) => week.week === '2026-11-30');
  assert.equal(day7?.d1, 1);
  assert.equal(day7?.d7, 0);
  assert.equal(day7?.d14, null);
  const day14 = weeklyCohorts(events, new Date('2026-12-20T00:00:00.000Z')).find((week) => week.week === '2026-11-30');
  assert.equal(day14?.d14, 0);
  assert.equal(day14?.d28, null);
  const day28 = weeklyCohorts(events, new Date('2027-01-03T00:00:00.000Z')).find((week) => week.week === '2026-11-30');
  assert.equal(day28?.d28, 0);
});

test('the accuracy gate fails a card cited by nothing and passes a sourced one', () => {
  const results = [{ title: 'Paris', url: 'https://example.com/paris', snippet: 'Paris is the capital.', domain: 'example.com', engines: ['web'] }];
  const empty: AnswerCard = { title: 'Paris', body: [{ type: 'text', text: 'Paris is the capital of France.' }] };
  const missed = scoreCard('paris', 'What is the capital of France?', empty, results);
  assert.equal(missed.citedZero, true);
  assert.equal(missed.pass, false);
  const sourced: AnswerCard = { title: 'Paris', body: [{ type: 'text', text: 'Paris is the capital of France. [1]' }, { type: 'citations', refs: [1] }] };
  const hit = scoreCard('paris', 'What is the capital of France?', sourced, results);
  assert.equal(hit.citedZero, false);
  assert.equal(hit.pass, true);
  assert.equal(hit.correct >= 6, true);
});
