import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { landingPath } from '../server/pricePages.ts';
import { answerSlug, renderCitedHtml } from '../shared/publicPage.ts';
import { retailAnswerLine, retailAsk, retailDealsFor, retailDocument, retailFactPages, retailSalesMarkdown, retailSalesRss, unquotedRetailFigures } from '../shared/retailDeals.ts';

test('every retail sale figure is in the retailer quote', () => {
  assert.deepEqual(unquotedRetailFigures(), []);
});

test('the sale feed states the Nintendo price and the Leesa window', () => {
  const markdown = retailSalesMarkdown();
  const rss = retailSalesRss('https://zo.fyi');
  for (const body of [markdown, rss]) {
    assert.equal(body.includes('$499.99'), true);
    assert.equal(body.includes('Offer valid 12/08/26 8:00 AM ET – 12/15/26 8:00 AM ET'), true);
    assert.equal(body.includes('affiliate'), false);
  }
  assert.equal(rss.includes('<item>'), true);
  assert.equal(rss.split('<item>').length - 1, 2);
});

test('a plain annual price stays off the retail sale list', () => {
  assert.equal(retailAsk('What is the Slack Pro price per user per month when paying annually?'), false);
  assert.equal(retailAsk('What is the suggested retail price?'), false);
});

test('the retail deal questions each match the card that states the figure', () => {
  const rows = JSON.parse(readFileSync('bench/browser/h2h-retail-deals.json', 'utf8')) as {
    id: string;
    question: string;
    figure: string;
    gold_url: string;
    gold_answer: string;
    as_of: string;
  }[];
  assert.equal(rows.length, 20);
  const seen = new Set<string>();
  for (const row of rows) {
    assert.equal(seen.has(row.question), false);
    seen.add(row.question);
    assert.equal(row.as_of, '2026-12-10');
    const cards = retailDealsFor(row.question);
    assert.equal(cards.length, 1, row.id);
    const card = cards[0]!;
    assert.equal(card.url, row.gold_url);
    assert.equal(card.detail.includes(row.figure), true, row.id);
    assert.equal(card.detail, row.gold_answer);
    const priced = /[$%]/.test(row.figure);
    if (priced) assert.equal(card.quote.toLowerCase().includes(row.figure.toLowerCase()), true, row.id);
  }
});

function doubled(value: string): boolean {
  const parts = value.trim().split(/\s+/);
  if (parts.length < 2 || parts.length % 2 !== 0) return false;
  const mid = parts.length / 2;
  return parts.slice(0, mid).join(' ') === parts.slice(mid).join(' ');
}

test('a retail answer page states the question once and leads with the asked figure', () => {
  const rows = JSON.parse(readFileSync('bench/browser/h2h-retail-deals.json', 'utf8')) as {
    id: string;
    question: string;
    figure: string;
  }[];
  for (const row of rows) {
    const doc = retailDocument(row.question);
    assert.ok(doc, row.id);
    assert.equal(doc.answer.includes(row.figure), true, row.id);
    assert.equal(doc.answer.startsWith('$1,544'), false, row.id);
    assert.equal(doc.answer.split(/\s+/).length > 4, true, row.id);
    const html = renderCitedHtml({ ...doc, slug: 'sample' }, 'https://zo.fyi');
    const title = html.match(/<title>(.*?)<\/title>/)?.[1] ?? '';
    const h1 = html.match(/<h1>(.*?)<\/h1>/)?.[1] ?? '';
    assert.equal(title, row.question);
    assert.equal(h1, row.question);
    assert.equal(doubled(title), false, row.id);
    const decode = (value: string) => value.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
    const visible = decode(html);
    assert.equal(html.includes('class="ask"'), false);
    assert.equal(visible.includes(doc.quote), true, row.id);
    assert.equal(visible.includes(doc.url), true, row.id);
    assert.match(html, new RegExp(`rel="canonical" href="https://zo\\.fyi/a/sample"`));
    const first = decode(html.match(/<p>(.*?)<\/p>/)?.[1] ?? '');
    assert.equal(first.includes(row.figure), true, row.id);
  }
  const line = retailAnswerLine(
    'Which mattresses does Leesa exclude from the Adjustable Bundle on the sale offer terms?',
    'Leesa says up to 30% Off the Adjustable Pro Bundle & Adjustable Bundle. Bundle includes the Adjustable Base Pro or Adjustable Base, your choice of Leesa mattress (excluding Natural Essential, Studio, & Kids mattresses), and Waterproof Mattress Protector. Up to 30% bundle savings based on the Twin XL Adjustable Bundle with the Original Mattress, Adjustable Base, and Waterproof Mattress Protector MSRP of $2,205 down to $1,544.',
  );
  assert.equal(line.includes('excluding Natural Essential, Studio, & Kids mattresses'), true);
  assert.equal(line.includes('$1,544'), false);
});

test('nintendo fact pages carry the question, the price, and the quote', () => {
  const pages = retailFactPages();
  assert.equal(pages.length >= 1, true);
  for (const page of pages) {
    assert.equal(answerSlug(page.question), page.slug);
    const html = renderCitedHtml(page, 'https://zo.fyi');
    assert.equal(html.includes(page.question), true);
    assert.equal(html.includes('$499.99'), true);
    assert.equal(html.includes(page.quote), true);
    assert.equal(html.includes(page.url), true);
    assert.equal(doubled(page.question), false);
    const first = html.match(/<p>(.*?)<\/p>/)?.[1] ?? '';
    assert.equal(first, page.answer);
  }
});

test('a question path is stored without the question', () => {
  assert.equal(landingPath('/q/how-much-is-slack'), '/q');
  assert.equal(landingPath('/deals'), '/deals');
  assert.equal(landingPath('/promos'), '/promos');
  assert.equal(landingPath('/api/v1/answer'), '/api');
  assert.equal(landingPath('/rules.md'), '/rules');
  assert.equal(landingPath('/price-check'), undefined);
});
