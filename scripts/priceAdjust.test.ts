import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { onRequestGet as priceAdjustPage } from '../functions/price-adjust.ts';
import { onRequestGet as priceAdjustMarkdown } from '../functions/price-adjust.md.ts';
import { onRequestGet as answerPage } from '../functions/a/[slug].ts';
import { EVENT_NAMES, notePriceAdjustLookup } from '../server/auth/events.ts';
import { COST_CHECKED, COST_NOW, costNowFromQuery, unquotedCostFigures } from '../shared/costNow.ts';
import { figuresIn } from '../shared/ground.ts';
import { purchaseFromQuery } from '../shared/holidayReturns.ts';
import { ADJUST_FACTS, COSTCO_ADJUST_CHECKED, lookupPriceAdjust, priceAdjustFromQuery, unquotedAdjustFigures } from '../shared/priceAdjust.ts';
import { d1Prepare } from './d1mem.ts';
import { DatabaseSync } from 'node:sqlite';

const ADJUST_QUESTIONS = [
  ['target-holiday', "Does Target's price adjustment cover a purchase on 2026-11-15?"],
  ['target-before', "Does Target's price adjustment cover a purchase on 2026-10-01?"],
  ['target-last', "Does Target's price adjustment cover a purchase on 2026-12-24?"],
  ['macys-holiday', "Does Macy's price adjustment cover a purchase on 2026-11-20?"],
  ['macys-before', "Does Macy's price adjustment cover a purchase on 2026-10-04?"],
  ['macys-after', "Does Macy's price adjustment cover a purchase on 2026-12-25?"],
  ['bestbuy-holiday', "Does Best Buy's price match cover a purchase on 2026-11-02?"],
  ['bestbuy-before', "Does Best Buy's price match cover a purchase on 2026-10-02?"],
  ['walmart-none', "Does Walmart's price match cover a purchase on 2026-12-01?"],
  ['amazon-none', "Does Amazon's price adjustment cover a purchase on 2026-12-05?"],
] as const;

test('six retailers answer with a quote and a URL, or say the page does not state one', () => {
  assert.deepEqual(ADJUST_FACTS.map((fact) => fact.retailer), ['Target', "Macy's", 'Best Buy', 'Walmart', 'Amazon', 'Costco']);
  for (const fact of ADJUST_FACTS) {
    assert.equal(fact.quotes.length > 0, true, fact.retailer);
    assert.match(fact.url, /^https:\/\//);
  }
  for (const [id, question] of ADJUST_QUESTIONS) {
    const lookup = priceAdjustFromQuery(question);
    assert.ok(lookup, id);
    assert.match(lookup.url, /^https:\/\//);
    assert.equal(lookup.quote.length > 0, true, id);
    const missing = unquotedAdjustFigures(lookup.answer, lookup.quote);
    assert.deepEqual(missing, [], `${id} ${lookup.answer}`);
    const says = /does not state/i.test(lookup.answer) || lookup.quote.split('\n').some((quote) => lookup.answer.includes(quote));
    assert.equal(says, true, id);
  }
  const bestBuy = priceAdjustFromQuery(ADJUST_QUESTIONS[6]![1]);
  assert.equal(bestBuy?.answer.includes('2027'), false);
  assert.equal(bestBuy?.answer.includes('Jan. 15'), true);
  const walmart = priceAdjustFromQuery(ADJUST_QUESTIONS[8]![1]);
  assert.match(walmart?.answer ?? '', /does not state a last day/);
  const amazon = priceAdjustFromQuery(ADJUST_QUESTIONS[9]![1]);
  assert.match(amazon?.answer ?? '', /does not state a price-adjustment window/);
  assert.equal(EVENT_NAMES.includes('price_adjust_lookup'), false);
});

test('a price-adjust page keeps the quote and drops the optional price', async () => {
  const res = await priceAdjustPage({
    request: new Request("https://zo.fyi/price-adjust?retailer=Macy's&date=2026-11-20&price=19.99"),
    params: {},
    env: {},
  } as Parameters<typeof priceAdjustPage>[0]);
  const html = await res.text();
  assert.equal(html.includes('19.99'), false);
  assert.equal(html.includes("Macy's's"), false);
  assert.match(html, /November 12 and December 24, 2026/);
  assert.match(html, /https:\/\/www\.macys\.com\/customer-service\/articles\/how-can-i-get-a-price-adjustment/);
  const md = await (await priceAdjustMarkdown({ request: new Request('https://zo.fyi/price-adjust.md') } as Parameters<typeof priceAdjustMarkdown>[0])).text();
  assert.equal(md.includes('19.99'), false);
  assert.match(md, /https:\/\/www\.target\.com\/help\/articles\/policies-guidelines\/price-match-guarantee/);
  assert.match(md, /https:\/\/www\.amazon\.com\/gp\/help\/customer\/display\.html\?nodeId=G9EAYKPV5YYDB8P7/);
  for (const fact of ADJUST_FACTS) {
    for (const quote of fact.quotes) assert.equal(md.includes(quote), true, quote.slice(0, 40));
  }
  assert.equal(html.includes('within 30 days of the date of purchase'), true);
  assert.equal(html.includes('a_id/628'), true);
  assert.equal(html.includes(`Checked ${COSTCO_ADJUST_CHECKED}.`), true);
  const page = html.replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/Checked [^<.]+\./g, ' ');
  const extra = figuresIn(page).filter((figure) => !ADJUST_FACTS.some((fact) => fact.quotes.join('\n').toLowerCase().includes(figure.toLowerCase())));
  assert.deepEqual(extra, []);
});

test('each cost-now page has the vendor URL, the checked date, and no unstated figure', async () => {
  assert.equal(COST_NOW.length, 20);
  const seen = new Set<string>();
  for (const row of COST_NOW) {
    assert.equal(seen.has(row.question), false, row.question);
    seen.add(row.question);
    assert.equal(costNowFromQuery(row.question)?.id, row.id);
    assert.match(row.url, /^https:\/\//);
    assert.equal(row.answer.includes(COST_CHECKED), true, row.id);
    assert.deepEqual(unquotedCostFigures(row), [], `${row.id} ${row.answer}`);
    const htmlRes = await answerPage({
      request: new Request(`https://zo.fyi/a/${row.slug}`),
      params: { slug: row.slug },
      env: {},
    } as Parameters<typeof answerPage>[0]);
    const html = await htmlRes.text();
    assert.equal(htmlRes.status, 200, row.slug);
    assert.equal(html.includes(row.url), true, row.id);
    assert.equal(html.includes(COST_CHECKED), true, row.id);
    const mdRes = await answerPage({
      request: new Request(`https://zo.fyi/a/${row.slug}.md`),
      params: { slug: `${row.slug}.md` },
      env: {},
    } as Parameters<typeof answerPage>[0]);
    const markdown = await mdRes.text();
    assert.equal(mdRes.headers.get('content-type'), 'text/markdown; charset=utf-8');
    assert.equal(markdown.includes(row.url), true, row.id);
    assert.equal(markdown.includes(COST_CHECKED), true, row.id);
  }
});

test('the fresh bench file is thirty new questions with the stored gold', () => {
  const rows = JSON.parse(readFileSync('bench/browser/h2h-price-adjust-2026-12-11.json', 'utf8')) as { id: string; question: string; gold_answer: string; gold_url: string }[];
  assert.equal(rows.length, 30);
  const costs = rows.slice(0, 20);
  const adjusts = rows.slice(20);
  assert.equal(costs.length, COST_NOW.length);
  for (const [index, row] of costs.entries()) {
    const stored = COST_NOW[index]!;
    assert.equal(row.question, stored.question);
    assert.equal(row.gold_answer, stored.answer);
    assert.equal(row.gold_url, stored.url);
  }
  for (const row of adjusts) {
    const lookup = priceAdjustFromQuery(row.question);
    assert.equal(row.gold_answer, lookup?.answer);
    assert.equal(row.gold_url, lookup?.url);
  }
});

test('price-adjust links sit on returns, deals, and i-bought pages', () => {
  const routes = JSON.parse(readFileSync('public/_routes.json', 'utf8')) as { include: string[]; exclude?: string[] };
  const listed = new Set([...routes.include, ...(routes.exclude ?? [])]);
  assert.equal(listed.has('/price-adjust'), true);
  assert.equal(listed.has('/price-adjust.md'), true);
  const sitemap = readFileSync('functions/sitemap.ts', 'utf8');
  assert.equal(sitemap.includes("'/price-adjust'"), true);
  assert.equal(sitemap.includes("'/price-adjust.md'"), true);
  const returns = readFileSync('functions/returns.ts', 'utf8');
  const deals = readFileSync('functions/deals.ts', 'utf8');
  assert.match(returns, /href="\/price-adjust"/);
  assert.match(deals, /href="\/price-adjust"/);
});

test('a price-adjust lookup stores the retailer and a human or crawler kind', async () => {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE events (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      props_json TEXT,
      created_at TEXT NOT NULL,
      subject_key TEXT
    );
  `);
  const env = { DB: { prepare(sql: string) { return d1Prepare(db, sql); } } } as never;
  await notePriceAdjustLookup(env, new Request("https://zo.fyi/price-adjust?retailer=Macy's&date=2026-11-20&price=19.99"), "Macy's");
  await notePriceAdjustLookup(env, new Request('https://zo.fyi/price-adjust', { headers: { 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' } }), 'Best Buy');
  await notePriceAdjustLookup(env, new Request('https://zo.fyi/price-adjust', { headers: { 'x-zo-bench': '1', 'user-agent': 'Mozilla/5.0' } }), 'Amazon');
  await notePriceAdjustLookup(env, new Request('https://zo.fyi/price-adjust', { headers: { 'user-agent': 'zo-bench' } }), 'Target');
  const rows = db.prepare('SELECT name, props_json FROM events').all() as { name: string; props_json: string }[];
  assert.equal(rows.length, 2);
  assert.equal(rows.every((row) => row.name === 'price_adjust_lookup'), true);
  const props = rows.map((row) => JSON.parse(row.props_json) as { retailer?: string; kind?: string; date?: string; price?: string });
  assert.deepEqual(props[0], { retailer: 'macys', kind: 'human' });
  assert.equal(props[0]?.date, undefined);
  assert.equal(props[0]?.price, undefined);
  assert.deepEqual(props[1], { retailer: 'bestbuy', kind: 'crawler' });
});

test('a dated price-adjust lookup is canonical to the bare page and noindex', async () => {
  const bare = await priceAdjustPage({ request: new Request('https://zo.fyi/price-adjust'), params: {}, env: {} } as Parameters<typeof priceAdjustPage>[0]);
  const bareHtml = await bare.text();
  assert.match(bareHtml, /rel="canonical" href="https:\/\/zo\.fyi\/price-adjust"/);
  assert.equal(bareHtml.includes('noindex'), false);
  assert.equal(bare.headers.get('x-robots-tag'), null);
  for (const retailer of ['Best Buy', 'Target', 'Amazon', "Macy's"]) {
    const res = await priceAdjustPage({
      request: new Request(`https://zo.fyi/price-adjust?retailer=${encodeURIComponent(retailer)}&date=2026-11-20`),
      params: {},
      env: {},
    } as Parameters<typeof priceAdjustPage>[0]);
    const html = await res.text();
    const lead = html.match(/<section>([\s\S]*?)<\/section>/)?.[1]?.match(/<p>(.*?)<\/p>/)?.[1] ?? '';
    const expected = lookupPriceAdjust(retailer, '2026-11-20')?.answer ?? '';
    assert.equal(lead, expected.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'), retailer);
    assert.match(html, /rel="canonical" href="https:\/\/zo\.fyi\/price-adjust"/);
    assert.equal(html.includes('price-adjust?retailer='), false, retailer);
    assert.match(html, /name="robots" content="noindex"/);
    assert.equal(res.headers.get('x-robots-tag'), 'noindex', retailer);
  }
});

test('a price change after purchase uses the stored adjustment, not a return day', () => {
  const rows = [
    ['Target price adjustment holiday 2026 deadline', ['on or before December 24, 2026']],
    ['If Target lowers the price after I buy, can I get the difference back?', ['on or before December 24, 2026']],
    ['Target price adjustment', ['on or before December 24, 2026']],
    ['Does Target refund the difference if the price drops after I buy?', ['on or before December 24, 2026']],
    ['Target price match after purchase', ['on or before December 24, 2026']],
    ['Best Buy price adjustment after purchase holiday 2026', ['through Jan. 15']],
    ['Best Buy price adjustment deadline', ['through Jan. 15']],
    ["Macy's price drop refund deadline", ['through December 24, 2026', '10 days']],
    ["Macy's price adjustment holiday 2026", ['through December 24, 2026', '10 days']],
    ['Walmart price adjustment after purchase', ['advertised on Walmart.com']],
    ['Does Amazon give a price adjustment if the price drops?', ["don't offer price matching compensation"]],
    ['Can I get a refund at Costco for a price drop', ['30 days']],
  ] as const;
  for (const [question, parts] of rows) {
    const found = priceAdjustFromQuery(question);
    assert.ok(found, question);
    for (const part of parts) assert.equal(found.answer.includes(part), true, question);
    assert.equal(/must be returned|extended holiday return|January 31, 2027/i.test(found.answer), false, question);
    assert.equal(purchaseFromQuery(question), undefined, question);
    assert.deepEqual(unquotedAdjustFigures(found.answer, found.quote), [], question);
  }
  const page = priceAdjustFromQuery('Target price adjustment holiday 2026 deadline');
  assert.equal(page?.answer.startsWith('Starting November 1, 2026'), true);
  const costco = priceAdjustFromQuery('Can I get a refund at Costco for a price drop');
  assert.match(costco?.url ?? '', /a_id\/628/);
  assert.equal(ADJUST_FACTS.find((fact) => fact.retailer === 'Costco')?.checked, COSTCO_ADJUST_CHECKED);
});
