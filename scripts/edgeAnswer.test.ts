import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clearEdgeAnswers, readEdgeAnswer, writeEdgeAnswer, type EdgeCache } from '../server/edgeAnswer.ts';
import { factCacheRequest } from '../server/factCache.ts';
import { sourceStamp } from '../shared/sourceStamp.ts';
import { questionStamp } from '../shared/questionPage.ts';

function memoryCache(): EdgeCache & { raw(url: string): Promise<string | undefined> } {
  const store = new Map<string, string>();
  return {
    async match(req) {
      const body = store.get(req.url);
      return body === undefined ? undefined : new Response(body);
    },
    async put(req, res) {
      store.set(req.url, await res.text());
    },
    async delete(req) {
      store.delete(req.url);
      return true;
    },
    async raw(url) {
      return store.get(url);
    },
  };
}

const changes: { name: string; url: string; date: string; text: string; nextDate: string; nextText: string }[] = [
  { name: 'plan price', url: 'https://example.com/peacock', date: '2026-12-09', text: 'Select $8.99', nextDate: '2026-12-09', nextText: 'Select $9.99' },
  { name: 'plan date', url: 'https://example.com/peacock', date: '2026-12-09', text: 'Select $8.99', nextDate: '2026-12-10', nextText: 'Select $8.99' },
  { name: 'rule text', url: 'https://www.federalregister.gov/a', date: '2026-12-09', text: 'Sec. 1.410(b)-2(f)', nextDate: '2026-12-09', nextText: 'Sec. 1.410(b)-2(g)' },
  { name: 'rule date', url: 'https://www.federalregister.gov/a', date: '2026-12-08', text: 'in force', nextDate: '2026-12-09', nextText: 'in force' },
  { name: 'postage text', url: 'https://pe.usps.com/text/dmm300/Notice123.htm', date: '2026-12-09', text: 'Flat Rate Envelope $11.36', nextDate: '2026-12-09', nextText: 'Flat Rate Envelope $12.65' },
  { name: 'postage date', url: 'https://pe.usps.com/text/dmm300/Notice123.htm', date: '2026-12-09', text: 'fuel 11.00%', nextDate: '2027-01-17', nextText: 'fuel 11.00%' },
  { name: 'usps average', url: 'https://about.usps.com/newsroom/national-releases/2026/1112-usps-recommends-shipping-price-adjustments-for-2027.htm', date: '2026-12-10', text: '5.9 percent', nextDate: '2026-12-10', nextText: '6.1 percent' },
  { name: 'usps fuel', url: 'https://www.federalregister.gov/documents/full_text/text/2026/12/07/2026-24730.txt', date: '2026-12-10', text: 'permanent fuel surcharge 11 percent', nextDate: '2026-12-11', nextText: 'permanent fuel surcharge 11 percent' },
  { name: 'question page', url: 'https://www.peacocktv.com/help/article/price-increase', date: 'Dec 9, 2026', text: 'Peacock Select monthly $8.99', nextDate: 'Dec 9, 2026', nextText: 'Peacock Select monthly $10.99' },
  { name: 'question date', url: 'https://www.peacocktv.com/help/article/price-increase', date: 'Dec 9, 2026', text: 'Peacock Select monthly $8.99', nextDate: 'Dec 10, 2026', nextText: 'Peacock Select monthly $8.99' },
  { name: 'both fields', url: 'https://example.com/both', date: '2026-12-01', text: 'old source', nextDate: '2026-12-02', nextText: 'new source' },
  { name: 'url identity', url: 'https://example.com/one', date: '2026-12-10', text: 'same words', nextDate: '2026-12-10', nextText: 'same words changed' },
  { name: 'stamp dollar', url: 'https://about.usps.com/news', date: '2026-12-10', text: 'No changes are made to the price of stamps', nextDate: '2026-12-10', nextText: 'Forever stamp $0.82' },
  { name: 'billing period', url: 'https://example.com/price', date: '2026-12-10', text: 'Pro $10 billed annually', nextDate: '2026-12-10', nextText: 'Pro $12 billed monthly' },
  { name: 'rename date', url: 'https://example.com/rename', date: '2026-03-04', text: 'renamed from Pro on March 4, 2026', nextDate: '2026-04-01', nextText: 'renamed from Pro on April 1, 2026' },
];

test('a matching source stamp replays the stored answer', async () => {
  clearEdgeAnswers();
  const cache = memoryCache();
  const stamp = sourceStamp({ url: 'https://example.com/a', date: '2026-12-10', text: 'Pro $10' });
  await writeEdgeAnswer('plan:pro', stamp, { hero: '$10' }, cache);
  const got = await readEdgeAnswer<{ hero: string }>('plan:pro', stamp, cache);
  assert.equal(got?.hero, '$10');
});

for (const change of changes) {
  test(`a changed ${change.name} source does not serve the stored answer`, async () => {
    clearEdgeAnswers();
    const cache = memoryCache();
    const before = sourceStamp({ url: change.url, date: change.date, text: change.text });
    const after = sourceStamp({ url: change.url, date: change.nextDate, text: change.nextText });
    assert.notEqual(`${before.hash}|${before.date}`, `${after.hash}|${after.date}`);
    await writeEdgeAnswer(change.name, before, { hero: 'STALE' }, cache);
    const got = await readEdgeAnswer<{ hero: string }>(change.name, after, cache);
    assert.equal(got, undefined);
    assert.notEqual(got?.hero, 'STALE');
  });
}

test('a question page cache key changes when the answer source changes', () => {
  const page = {
    slug: 'price-demo',
    question: 'What is the demo price?',
    answer: 'Demo costs $10. https://example.com/demo Checked Dec 9, 2026.',
    url: 'https://example.com/demo',
  };
  const first = factCacheRequest('/q/price-demo', 'zo.fyi', questionStamp(page));
  const next = factCacheRequest('/q/price-demo', 'zo.fyi', questionStamp({ ...page, answer: 'Demo costs $12. https://example.com/demo Checked Dec 10, 2026.' }));
  assert.notEqual(first.url, next.url);
  assert.equal(new URL(first.url).searchParams.get('src'), questionStamp(page).hash);
});
