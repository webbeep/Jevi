import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { figuresIn } from '../shared/ground.ts';
import { landingPath } from '../server/pricePages.ts';
import { answerSlug, renderCitedHtml } from '../shared/publicPage.ts';
import { retailAnswerLine, retailAsk, retailDealsFor, retailDocument, retailFactPages, retailSalesMarkdown, retailSalesRss, retailTwinMap, unquotedRetailFigures } from '../shared/retailDeals.ts';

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

test('a plain Nintendo bundle price uses the stored suggested retail price', () => {
  const asks = [
    'How much is the Nintendo Switch 2 Sports Resort bundle?',
    'What is the price of the Nintendo Switch 2 Sports Resort bundle?',
    'Nintendo Switch 2 Sports Resort bundle price',
  ];
  for (const query of asks) {
    const cards = retailDealsFor(query);
    assert.equal(cards.length, 1, query);
    assert.equal(cards[0]?.id, 'nintendo-price', query);
    const line = retailAnswerLine(query, cards[0]!.detail);
    assert.equal(line, '$499.99 is the suggested retail price Nintendo states.');
    assert.equal(line.includes('$27.98'), false);
  }
  const stored = retailAnswerLine('What does Nintendo state about the suggested retail price for the Nintendo Switch 2 Sports Resort bundle?', retailDealsFor('What does Nintendo state about the suggested retail price for the Nintendo Switch 2 Sports Resort bundle?')[0]!.detail);
  assert.equal(stored.includes('$499.99'), true);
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
    const money = row.figure.match(/\$[\d,.]+(?:\.\d+)?|\d+%/)?.[0];
    const at = money ? doc.answer.indexOf(money) : doc.answer.toLowerCase().indexOf(row.figure.toLowerCase());
    assert.equal(at >= 0 && at < 60, true, row.id);
    assert.equal(doc.answer.split(row.figure).length - 1, 1, row.id);
    assert.match(doc.answer, /\b(Nintendo|Leesa)\b/, row.id);
    assert.equal(/[$%]/.test(doc.answer.slice(0, Math.max(0, at))), false, row.id);
    assert.equal(doc.answer.split(/\s+/).length > 4, true, row.id);
    assert.equal(doc.answer.includes('..'), false, row.id);
    for (const figure of figuresIn(doc.answer)) {
      assert.equal(doc.quote.toLowerCase().includes(figure.toLowerCase()), true, `${row.id}:${figure}`);
    }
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

test('reworded retail pages point at the shorter question', () => {
  const rows = JSON.parse(readFileSync('bench/browser/h2h-retail-deals.json', 'utf8')) as { question: string }[];
  const pages = rows.map((row) => ({ slug: answerSlug(row.question), query: row.question }));
  const map = retailTwinMap(pages);
  const facts = retailFactPages();
  assert.equal(facts.length, 8);
  for (const fact of facts) {
    const kept = map.get(fact.slug);
    assert.ok(kept, fact.slug);
    assert.equal(pages.some((page) => page.slug === kept), true);
    assert.equal(kept === fact.slug, false);
  }
  assert.equal(map.get('what-does-leesa-say-a-strike-through-or-referenc-389cd335'), 'does-leesa-say-the-strike-through-price-is-neces-aeb54358');
  assert.equal(map.get('what-dates-and-clock-times-does-leesa-print-for--228e45b6'), 'does-the-leesa-sale-offer-terms-page-state-an-en-1e9a573d');
  assert.equal(map.has('does-leesa-say-the-strike-through-price-is-neces-aeb54358'), false);
  assert.equal(map.has('does-the-leesa-sale-offer-terms-page-state-an-en-1e9a573d'), false);
  assert.equal(map.get('what-combined-value-does-nintendo-state-for-the--f8f23aed'), undefined);
});

test('a deal-end question uses the stored end, in a full sentence', () => {
  const deal = 'When does the Nintendo Switch 2 Sports Resort bundle deal end';
  assert.equal(retailAsk(deal), true);
  assert.equal(retailAnswerLine(deal, retailDealsFor(deal)[0]?.detail ?? ''), 'Offer Ends Dec. 19.');
  const offer = 'Nintendo bundle offer end date';
  assert.equal(retailAnswerLine(offer, retailDealsFor(offer)[0]?.detail ?? ''), 'Nintendo says Offer Ends Dec. 19.');
  const sale = 'Is the Leesa adjustable bundle still on sale';
  const line = retailAnswerLine(sale, retailDealsFor(sale)[0]?.detail ?? '');
  assert.equal(line.includes('12/15/26'), true);
  assert.equal(line.startsWith('Leesa says Offer valid'), true);
  assert.equal(/^[a-z]/.test(line), false);
});

test('a question path is stored without the question', () => {
  assert.equal(landingPath('/q/how-much-is-slack'), '/q');
  assert.equal(landingPath('/deals'), '/deals');
  assert.equal(landingPath('/promos'), '/promos');
  assert.equal(landingPath('/api/v1/answer'), '/api');
  assert.equal(landingPath('/rules.md'), '/rules');
  assert.equal(landingPath('/price-check'), undefined);
});
