import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { onRequestGet } from '../functions/returns.ts';
import { keptAnswerSlugs } from '../server/publicAnswer.ts';
import { renderCitedHtml } from '../shared/publicPage.ts';
import { returnAsk, returnDocument, returnFactsFor, unquotedReturnFigures } from '../shared/holidayReturns.ts';

test('every return figure is in the retailer quote', () => {
  assert.deepEqual(unquotedReturnFigures(), []);
});

test('a price question is not a holiday return', () => {
  assert.equal(returnAsk('What is the Amazon Prime monthly price?'), false);
  assert.equal(returnAsk('What is the Slack Pro price per user per month when paying annually?'), false);
  assert.equal(returnAsk('AAPL stock price'), false);
});

test('the holiday return questions each name one fact the page states', () => {
  const rows = JSON.parse(readFileSync('bench/browser/h2h-holiday-returns.json', 'utf8')) as {
    id: string;
    question: string;
    figure: string;
    gold_answer: string;
    gold_url: string;
  }[];
  const retail = JSON.parse(readFileSync('bench/browser/h2h-retail-deals.json', 'utf8')) as { question: string }[];
  const promo = JSON.parse(readFileSync('bench/browser/h2h-promo-window.json', 'utf8')) as { question: string }[];
  const jan = JSON.parse(readFileSync('bench/browser/h2h-jan2027-multi.json', 'utf8')) as { question: string }[];
  const older = new Set([...retail, ...promo, ...jan].map((row) => row.question));
  assert.equal(rows.length, 20);
  const seen = new Set<string>();
  for (const row of rows) {
    assert.equal(seen.has(row.question), false, row.id);
    assert.equal(older.has(row.question), false, row.id);
    seen.add(row.question);
    const facts = returnFactsFor(row.question);
    assert.equal(facts.length, 1, row.id);
    const fact = facts[0]!;
    assert.equal(fact.id, row.id);
    assert.equal(fact.detail, row.gold_answer, row.id);
    assert.equal(fact.detail.includes(row.figure), true, row.id);
    assert.equal(fact.url, row.gold_url);
    const purchase = fact.part === 'purchase';
    if (purchase) assert.equal(/january 31, 2027|jan\. 15, 2027/i.test(fact.detail), false, row.id);
  }
});

test('the returns page keeps each fact in its own paragraph and the json-ld matches it', async () => {
  const res = await onRequestGet({ request: new Request('https://zo.fyi/returns'), params: {} } as Parameters<typeof onRequestGet>[0]);
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.equal(html.includes('affiliate'), false);
  assert.match(html, /rel="canonical" href="https:\/\/zo\.fyi\/returns"/);
  const decode = (value: string) => value.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  const paragraphs = [...html.matchAll(/<p>(.*?)<\/p>/g)].map((match) => decode(match[1] ?? ''));
  const answers = [...html.matchAll(/"text":"(.*?)"/g)].map((match) => JSON.parse(`"${match[1]}"`) as string);
  assert.equal(answers.length, 20);
  for (const answer of answers) assert.equal(paragraphs.includes(answer), true, answer);
  assert.equal(html.includes('October 1, 2026 through December 31, 2026'), true);
  assert.equal(html.includes('January 31, 2027'), true);
  assert.equal(html.includes('December 26, 2026'), true);
  assert.equal(html.includes('December 04, 2026'), true);
});

test('a return answer page states the question once and quotes the retailer page', () => {
  const rows = JSON.parse(readFileSync('bench/browser/h2h-holiday-returns.json', 'utf8')) as {
    id: string;
    question: string;
    figure: string;
    gold_url: string;
  }[];
  for (const row of rows) {
    const doc = returnDocument(row.question);
    assert.ok(doc, row.id);
    assert.equal(doc.question, row.question);
    assert.equal(doc.answer.includes(row.figure), true, row.id);
    assert.equal(doc.url, row.gold_url);
    assert.equal(doc.quote.toLowerCase().includes(row.figure.toLowerCase()), true, row.id);
    const html = renderCitedHtml({ ...doc, slug: 'sample' }, 'https://zo.fyi');
    const decode = (value: string) => value.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
    const title = decode(html.match(/<title>(.*?)<\/title>/)?.[1] ?? '');
    const h1 = decode(html.match(/<h1>(.*?)<\/h1>/)?.[1] ?? '');
    assert.equal(title, row.question);
    assert.equal(h1, row.question);
    assert.equal(html.includes('class="ask"'), false);
    assert.equal(html.includes(row.gold_url), true, row.id);
  }
});

test('retail and return pages stay listed after newer answers', () => {
  const retail = JSON.parse(readFileSync('bench/browser/h2h-retail-deals.json', 'utf8')) as { question: string }[];
  const holiday = JSON.parse(readFileSync('bench/browser/h2h-holiday-returns.json', 'utf8')) as { question: string }[];
  const rows = [
    ...Array.from({ length: 50 }, (_, index) => ({
      slug: `newer-${index}`,
      query: 'What is the Slack Pro price per user per month when paying annually?',
      title: 'Slack Pro',
    })),
    { slug: 'leesa-kept', query: retail[0]!.question, title: 'Leesa' },
    { slug: 'return-kept', query: holiday[0]!.question, title: 'Walmart' },
  ];
  const listed = keptAnswerSlugs(rows, 50);
  assert.equal(listed.some((row) => row.slug === 'leesa-kept'), true);
  assert.equal(listed.some((row) => row.slug === 'return-kept'), true);
  assert.equal(listed.filter((row) => row.slug.startsWith('newer-')).length, 50);
});
