import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { onRequestGet as dealsGet } from '../functions/deals.ts';
import { onRequestGet } from '../functions/returns.ts';
import { onRequestGet as returnsCalendar } from '../functions/returns.ics.ts';
import { onRequestGet as returnsMarkdown } from '../functions/returns.md.ts';
import { keptAnswerSlugs } from '../server/publicAnswer.ts';
import { renderAnswerHtml, renderAnswerMarkdown, renderCitedHtml, renderCitedMarkdown } from '../shared/publicPage.ts';
import { figuresIn, groundAnswer } from '../shared/ground.ts';
import { COSTCO_RETURN_CHECKED, COSTCO_RETURN_ELECTRONICS, COSTCO_RETURN_GENERAL, COSTCO_RETURN_URL, LOFTIE_RETURN, RETURN_FACTS, costcoReturnAnswer, costcoReturnAsk, holidayPolicyFromQuery, loftieDocument, loftieReturnAsk, lookupPurchase, purchaseFromQuery, returnAsk, returnCalendarEvents, returnCalendarIcs, returnDocument, returnFactsFor, returnWindowsMarkdown, unquotedReturnFigures } from '../shared/holidayReturns.ts';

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
  assert.equal(html.includes('noindex'), false);
  assert.equal(res.headers.get('x-robots-tag'), null);
  const decode = (value: string) => value.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  const paragraphs = [...html.matchAll(/<p>(.*?)<\/p>/g)].map((match) => decode(match[1] ?? ''));
  const answers = [...html.matchAll(/"text":"(.*?)"/g)].map((match) => JSON.parse(`"${match[1]}"`) as string);
  assert.equal(answers.length, 25);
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

test('a purchase date uses only the stored holiday window', () => {
  const inside = lookupPurchase('Walmart', '2026-10-01');
  const outside = lookupPurchase('Walmart', '2026-09-30');
  assert.ok(inside && outside);
  assert.equal(inside.inside, true);
  assert.equal(outside.inside, false);
  assert.equal(inside.answer.startsWith('January 31, 2027'), true);
  assert.equal(inside.answer.includes('Some exceptions apply'), true);
  assert.equal(outside.answer, "Walmart's holiday page does not state a window for that date.");
  assert.equal(outside.answer.includes('January 31, 2027'), false);
  for (const row of [inside, outside]) {
    for (const figure of figuresIn(row.answer)) {
      assert.equal(row.quote.toLowerCase().includes(figure.toLowerCase()), true, figure);
    }
    assert.equal(row.url.startsWith('https://'), true);
  }
  const early = lookupPurchase('Best Buy', '2026-10-30');
  const late = lookupPurchase('Best Buy', '2026-12-31');
  assert.ok(early && late);
  assert.equal(early.answer.startsWith('Most Best Buy purchases Jan. 15, 2027.'), true);
  assert.equal(late.answer.startsWith('Most Best Buy purchases Jan. 15, 2027.'), true);
  assert.equal(early.answer.includes('My Best Buy Plus and My Best Buy Total'), true);
  assert.equal(early.answer.includes('Purchases made Oct. 30 - Dec. 3, 2026: Jan. 31, 2027.'), false);
  assert.equal(late.answer.includes('My Best Buy Plus and My Best Buy Total'), true);
  assert.equal(lookupPurchase("Macy's", '2026-10-01')?.answer, "Macy's holiday page does not state a window for that date.");
  for (const iso of ['2026-11-01', '2026-11-20', '2026-12-24']) {
    const answer = lookupPurchase('Target', iso)?.answer ?? '';
    assert.equal(answer.includes('Electronics & Entertainment items, excluding Apple and Beats'), true, iso);
    assert.equal(answer.includes('January 24, 2027'), true, iso);
    assert.equal(answer.includes('Apple & Beats products and mobile phones'), true, iso);
    assert.equal(answer.includes('January 8, 2027'), true, iso);
    assert.equal(answer.includes('most Target Plus items'), true, iso);
    assert.equal(answer.includes('December 26, 2026'), true, iso);
    const quote = lookupPurchase('Target', iso)?.quote ?? '';
    for (const figure of figuresIn(answer)) {
      assert.equal(quote.toLowerCase().includes(figure.toLowerCase()), true, `${iso}:${figure}`);
    }
  }
  assert.equal(lookupPurchase('Target', '2026-12-25')?.answer, "Target's holiday page does not state a window for that date.");
  assert.equal(lookupPurchase('Target', '2026-12-25')?.inside, false);
  const amazon = lookupPurchase('Amazon', '2026-11-20');
  assert.equal(amazon?.answer.startsWith('January 31, 2027'), true);
  assert.equal(amazon?.answer.includes('January 15, 2027'), true);
  assert.equal(lookupPurchase('Walmart', '2026-11-15')?.answer.startsWith('January 31, 2027'), true);
  assert.equal(lookupPurchase("Macy's", '2026-11-10')?.answer.startsWith('January 31, 2027'), true);
  assert.equal(lookupPurchase('Best Buy', '2026-10-30')?.answer.startsWith('Most Best Buy purchases Jan. 15, 2027.'), true);
  assert.equal(lookupPurchase('Amazon', '2026-11-01')?.answer.includes('January 15, 2027'), true);
  assert.equal(lookupPurchase("Macy's", '2026-10-05')?.answer.includes('30 days of purchase'), true);
  assert.equal(lookupPurchase('Costco', '2026-12-01'), undefined);
});

test('the dated return questions are new and follow the stored window', () => {
  const rows = JSON.parse(readFileSync('bench/browser/h2h-returns-by-date.json', 'utf8')) as {
    id: string;
    question: string;
    figure: string;
    gold_answer: string;
    gold_url: string;
  }[];
  const older = ['h2h-retail-deals.json', 'h2h-promo-window.json', 'h2h-jan2027-multi.json', 'h2h-holiday-returns.json']
    .flatMap((name) => JSON.parse(readFileSync(`bench/browser/${name}`, 'utf8')) as { question: string }[])
    .map((row) => row.question);
  assert.equal(rows.length, 20);
  const seen = new Set<string>();
  for (const row of rows) {
    assert.equal(seen.has(row.question), false, row.id);
    seen.add(row.question);
    assert.equal(older.includes(row.question), false, row.id);
    const found = purchaseFromQuery(row.question);
    assert.ok(found, row.id);
    assert.equal(found.answer, row.gold_answer, row.id);
    assert.equal(found.url, row.gold_url, row.id);
    assert.equal(found.answer.includes(row.figure), true, row.id);
    const edge = row.id.endsWith('-before') || row.id.endsWith('-after');
    assert.equal(found.inside, !edge, row.id);
    if (edge) assert.equal(figuresIn(found.answer).length, 0, row.id);
    for (const figure of figuresIn(found.answer)) {
      assert.equal(found.quote.toLowerCase().includes(figure.toLowerCase()), true, `${row.id}:${figure}`);
    }
  }
  const open = purchaseFromQuery(rows.find((row) => row.id === 'bestbuy-open')!.question);
  const close = purchaseFromQuery(rows.find((row) => row.id === 'bestbuy-close')!.question);
  assert.equal(open?.answer.startsWith('Most Best Buy purchases Jan. 15, 2027.'), true);
  assert.equal(open?.answer.includes('My Best Buy Plus'), false);
  assert.equal(close?.answer.includes('Purchases made Oct. 30 - Dec. 3, 2026: Jan. 31, 2027.'), false);
  assert.equal(purchaseFromQuery('I bought an Apple laptop at Amazon on December 5, 2026, what is the last day to return it?')?.answer.startsWith('January 15, 2027'), true);
  assert.equal(purchaseFromQuery('I bought AirPods at Amazon on December 5, 2026, what is the last day to return it?')?.answer.startsWith('January 15, 2027'), true);
  assert.equal(purchaseFromQuery("I bought a Dyson vacuum at Macy's on December 2, 2026, what is the last day to return it?")?.answer.startsWith('January 31, 2027'), false);
  assert.equal(purchaseFromQuery('I bought a Verizon phone at Best Buy on November 20, 2026, what is the last day to return it?')?.answer.startsWith('Most Best Buy purchases Jan. 15, 2027'), false);
  assert.equal(purchaseFromQuery('I bought a cell phone at Best Buy on November 20, 2026, what is the last day to return it?')?.answer.startsWith('Most Best Buy purchases Jan. 15, 2027'), false);
  const basket = purchaseFromQuery('I bought a basket at Target on November 1, 2026, what is the last day to return it?');
  assert.equal(basket?.answer.startsWith('January 24, 2027'), false);
  assert.equal(basket?.answer.includes('January 24, 2027'), false);
});

test('a Best Buy lookup states most and member dates once each and does not repeat a quote', async () => {
  const res = await onRequestGet({ request: new Request('https://zo.fyi/returns?retailer=Best+Buy&date=2026-12-10') } as Parameters<typeof onRequestGet>[0]);
  const html = await res.text();
  const section = html.match(/<section>([\s\S]*?)<\/section>/)?.[1] ?? '';
  const first = section.match(/<p>(.*?)<\/p>/)?.[1] ?? '';
  assert.match(html, /rel="canonical" href="https:\/\/zo\.fyi\/returns"/);
  assert.equal(html.includes('returns?retailer='), false);
  assert.match(html, /name="robots" content="noindex"/);
  assert.equal(res.headers.get('x-robots-tag'), 'noindex');
  assert.equal(first.startsWith('Most Best Buy purchases Jan. 15, 2027.'), true);
  assert.equal(first.includes('My Best Buy Plus and My Best Buy Total'), true);
  assert.equal(first.includes('Purchases made Oct. 30 - Dec. 3, 2026: Jan. 31, 2027.'), false);
  const blocks = [...section.matchAll(/<blockquote>(.*?)<\/blockquote>/g)].map((match) => match[1] ?? '');
  assert.equal(new Set(blocks).size, blocks.length);
  assert.equal(blocks.filter((block) => block.includes('Purchases made Oct. 30 through Dec. 31')).length, 1);
  const macys = await onRequestGet({ request: new Request("https://zo.fyi/returns?retailer=Macy's&date=2026-10-01") } as Parameters<typeof onRequestGet>[0]);
  const macysHtml = await macys.text();
  const macysFirst = macysHtml.match(/<section>([\s\S]*?)<\/section>/)?.[1]?.match(/<p>(.*?)<\/p>/)?.[1] ?? '';
  assert.equal(macysFirst, "Macy's holiday page does not state a window for that date.");
  for (const iso of ['2026-11-01', '2026-11-20', '2026-12-24']) {
    const page = await onRequestGet({ request: new Request(`https://zo.fyi/returns?retailer=Target&date=${iso}`) } as Parameters<typeof onRequestGet>[0]);
    const body = await page.text();
    const lead = body.match(/<section>([\s\S]*?)<\/section>/)?.[1]?.match(/<p>(.*?)<\/p>/)?.[1] ?? '';
    assert.equal(lead.includes('Electronics &amp; Entertainment items, excluding Apple and Beats'), true, iso);
    assert.equal(lead.includes('January 24, 2027'), true, iso);
    assert.equal(lead.includes('Apple &amp; Beats products and mobile phones'), true, iso);
    assert.equal(lead.includes('January 8, 2027'), true, iso);
    assert.equal(lead.includes('most Target Plus items'), true, iso);
    assert.match(body, /rel="canonical" href="https:\/\/zo\.fyi\/returns"/);
    assert.equal(page.headers.get('x-robots-tag'), 'noindex');
    assert.equal(body.includes('https://www.target.com/help/articles/holiday-help/holiday-help-faqs'), true, iso);
  }
  const outside = await onRequestGet({ request: new Request('https://zo.fyi/returns?retailer=Target&date=2026-12-25') } as Parameters<typeof onRequestGet>[0]);
  const outsideLead = (await outside.text()).match(/<section>([\s\S]*?)<\/section>/)?.[1]?.match(/<p>(.*?)<\/p>/)?.[1] ?? '';
  assert.equal(outsideLead, "Target's holiday page does not state a window for that date.");
  const amazonPage = await onRequestGet({ request: new Request('https://zo.fyi/returns?retailer=Amazon&date=2026-11-20') } as Parameters<typeof onRequestGet>[0]);
  const amazonHtml = await amazonPage.text();
  const amazonLead = amazonHtml.match(/<section>([\s\S]*?)<\/section>/)?.[1]?.match(/<p>(.*?)<\/p>/)?.[1] ?? '';
  assert.equal(amazonLead.startsWith('January 31, 2027'), true);
  assert.equal(amazonLead.includes('January 15, 2027'), true);
  assert.equal(amazonHtml.includes('https://www.aboutamazon.com/news/retail/amazon-holiday-return-policy'), true);
  assert.equal(readFileSync('functions/sitemap.ts', 'utf8').includes("'/returns'"), true);
  assert.equal(readFileSync('functions/sitemap.ts', 'utf8').includes('returns?'), false);
});

test('the returns lookup is a GET form without an email field', async () => {
  const res = await onRequestGet({ request: new Request('https://zo.fyi/returns?retailer=Walmart&date=2026-09-30') } as Parameters<typeof onRequestGet>[0]);
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /method="get"/);
  assert.equal(html.includes('type="email"'), false);
  assert.equal(html.includes('sign up'), false);
  assert.equal(html.includes('affiliate'), false);
  const section = html.match(/<section>([\s\S]*?)<\/section>/)?.[1] ?? '';
  const first = section.match(/<p>(.*?)<\/p>/)?.[1] ?? '';
  assert.equal(first.includes('does not state a window'), true);
  assert.equal(first.includes('January 31'), false);
  assert.equal(section.includes('<blockquote>'), true);
  assert.equal(section.includes('https://corporate.walmart.com/askwalmart/what-is-walmarts-holiday-return-policy'), true);
});

test('the homepage html links the return lookup next to privacy and terms', () => {
  const html = readFileSync('index.html', 'utf8');
  assert.match(html, /<a href="\/returns">Returns<\/a>/);
  assert.match(html, /href="\/privacy"/);
  assert.match(html, /href="\/terms"/);
});

test('the returns and deals pages link each other', async () => {
  const returns = await onRequestGet({ request: new Request('https://zo.fyi/returns'), params: {} } as Parameters<typeof onRequestGet>[0]);
  const returnsHtml = await returns.text();
  assert.match(returnsHtml, /href="\/deals"/);
  assert.match(returnsHtml, /href="\/returns\.md"/);
  const deals = await dealsGet({ request: new Request('https://zo.fyi/deals') } as Parameters<typeof dealsGet>[0]);
  const dealsHtml = await deals.text();
  assert.match(dealsHtml, /href="\/returns"/);
});

test('returns.md is the stored windows and adds no figure the html page lacks', async () => {
  const mdRes = await returnsMarkdown({ request: new Request('https://zo.fyi/returns.md') } as Parameters<typeof returnsMarkdown>[0]);
  assert.equal(mdRes.headers.get('content-type'), 'text/markdown; charset=utf-8');
  const markdown = await mdRes.text();
  assert.equal(markdown.includes('ZO needs JavaScript'), false);
  assert.equal(markdown, returnWindowsMarkdown());
  for (const retailer of ['Walmart', 'Amazon', 'Target', "Macy's", 'Best Buy']) {
    assert.equal(markdown.includes(`## ${retailer}`), true, retailer);
  }
  assert.equal(markdown.includes('January 31, 2027'), true);
  assert.equal(markdown.includes('Jan. 15, 2027'), true);
  const htmlRes = await onRequestGet({ request: new Request('https://zo.fyi/returns'), params: {} } as Parameters<typeof onRequestGet>[0]);
  const html = await htmlRes.text();
  const decode = (value: string) => value.replace(/&amp;/g, '&').replace(/&#39;/g, "'");
  const page = decode(html.replace(/<[^>]+>/g, ' '));
  const extra = figuresIn(markdown).filter((figure) => !page.toLowerCase().includes(figure.toLowerCase()));
  assert.deepEqual(extra, []);
});

test('an i-bought page links to the return lookup and keeps a single Macy possessive', () => {
  const query = "I bought a frame at Macy's on January 1, 2027, what is the last day to return it?";
  const page = {
    slug: 'i-bought-a-frame-at-macy-s-on-january-1-2027-wha-3141ebec',
    query,
    title: query,
    description: '',
    body: "Macy's's holiday page does not state a window for that date.\nhttps://www.macys.com/customer-service/articles/macys-holiday-2026-return-policy",
  };
  const html = renderAnswerHtml(page, 'https://zo.fyi');
  const markdown = renderAnswerMarkdown(page);
  assert.equal(html.includes("Macy's's"), false);
  assert.equal(html.includes('Macy&#39;s&#39;s'), false);
  assert.equal(markdown.includes("Macy's's"), false);
  assert.match(html, /Macy&#39;s holiday page does not state a window for that date\./);
  assert.match(markdown, /Macy's holiday page does not state a window for that date\./);
  assert.match(html, /https:\/\/www\.macys\.com\/customer-service\/articles\/macys-holiday-2026-return-policy/);
  assert.match(markdown, /https:\/\/www\.macys\.com\/customer-service\/articles\/macys-holiday-2026-return-policy/);
  assert.match(html, /href="\/returns"/);
  assert.match(html, /href="\/price-adjust"/);
  assert.match(markdown, /\[Look up another purchase date\]\(\/returns\)/);
  assert.match(markdown, /\[Price adjustment\]\(\/price-adjust\)/);
});

test('the five return-topic pages link /returns and keep the stored sentence', () => {
  const pages = [
    { slug: 'what-return-dates-does-best-buy-state-for-my-bes-318fb77f', query: 'What return dates does Best Buy state for My Best Buy Plus and My Best Buy Total members?' },
    { slug: 'what-return-period-does-best-buy-state-for-activ-d8039142', query: 'What return period does Best Buy state for activatable devices, including Verizon?' },
    { slug: 'what-return-period-does-best-buy-state-for-holid-af9dc57c', query: 'What return period does Best Buy state for holiday decorations?' },
    { slug: 'what-return-window-does-macy-s-state-for-items-s-634679ec', query: "What return window does Macy's state for items sold by Dyson and Mac Duggal?" },
    { slug: 'when-does-target-say-the-holiday-return-window-b-2a4d0bbd', query: 'When does Target say the holiday return window begins?' },
  ];
  for (const row of pages) {
    const doc = returnDocument(row.query);
    assert.ok(doc, row.slug);
    const page = { ...doc, slug: row.slug };
    const html = renderCitedHtml(page, 'https://zo.fyi');
    const markdown = renderCitedMarkdown(page);
    assert.match(html, /href="\/returns"/);
    assert.match(markdown, /\[Look up another purchase date\]\(\/returns\)/);
    assert.equal(markdown.includes(doc.answer), true, row.slug);
    assert.equal(html.includes(doc.url), true, row.slug);
    assert.equal(markdown.includes(doc.url), true, row.slug);
  }
});

test('the Amazon Apple page links /returns and keeps the stored sentence', () => {
  const query = 'Through what date does Amazon accept holiday returns of Apple products?';
  const doc = returnDocument(query);
  assert.ok(doc);
  assert.equal(doc.quote.includes('January 15, 2027'), true);
  const page = { ...doc, slug: 'through-what-date-does-amazon-accept-holiday-ret-a673e212' };
  const html = renderCitedHtml(page, 'https://zo.fyi');
  const markdown = renderCitedMarkdown(page);
  assert.match(html, /href="\/returns"/);
  assert.match(markdown, /\[Look up another purchase date\]\(\/returns\)/);
  assert.equal(html.includes('href="/price-adjust"'), false);
  assert.equal(markdown.includes(doc.answer), true);
  assert.equal(html.includes(doc.url), true);
});

test('Loftie holiday returns cite loftie.com and stay off the retailer calendar', async () => {
  const loftiePage = loftieDocument("What is Loftie's holiday return policy?");
  assert.ok(loftiePage);
  assert.equal(loftiePage.quote, LOFTIE_RETURN.quote);
  assert.equal(loftiePage.url, 'https://loftie.com/');
  const loftieHtml = renderCitedHtml({ ...loftiePage, slug: 'loftie-s-holiday-return-policy-86b83322' }, 'https://zo.fyi');
  assert.equal(loftieHtml.includes(LOFTIE_RETURN.quote), true);
  assert.equal(loftieReturnAsk("What is Loftie's holiday return policy?"), true);
  assert.equal(loftieReturnAsk('What is the Lofta holiday return policy?'), false);
  assert.equal(loftieReturnAsk('What is the Lottie Holiday return policy?'), false);
  const htmlRes = await onRequestGet({ request: new Request('https://zo.fyi/returns'), params: {} } as Parameters<typeof onRequestGet>[0]);
  const html = await htmlRes.text();
  const markdown = returnWindowsMarkdown();
  for (const page of [html, markdown]) {
    assert.equal(page.includes(LOFTIE_RETURN.quote), true);
    assert.equal(page.includes('https://loftie.com/'), true);
    assert.equal(page.includes('Dec 12, 2026'), true);
    assert.equal(page.includes('lottieholiday.com'), false);
    assert.equal(page.includes('lofta.com'), false);
    assert.equal(page.includes('loftystyle.com'), false);
    assert.equal(page.toLowerCase().includes('10 business days'), false);
    assert.equal(page.toLowerCase().includes('support documentation'), false);
  }
  assert.equal(returnCalendarIcs().includes('loftie.com'), false);
  assert.equal(html.includes(COSTCO_RETURN_ELECTRONICS), true);
  assert.equal(html.includes(COSTCO_RETURN_GENERAL), true);
  assert.equal(html.includes(COSTCO_RETURN_URL), true);
  assert.equal(html.includes(COSTCO_RETURN_CHECKED), true);
  assert.equal(markdown.includes(COSTCO_RETURN_ELECTRONICS), true);
  assert.equal(returnCalendarIcs().includes('costco.com'), false);
  assert.equal(costcoReturnAsk('How long does Costco give to return electronics?'), true);
  assert.equal(costcoReturnAnswer('How long does Costco give to return electronics?').includes('90 days'), true);
  assert.equal(costcoReturnAnswer('How long does Costco give to return electronics?').includes('from the date the member received the merchandise'), true);
  assert.equal(costcoReturnAsk('Can I get a refund at Costco for a price drop'), false);
  const fees = RETURN_FACTS.filter((fact) => fact.part === 'fee').map((fact) => fact.detail);
  assert.equal(fees.some((line) => /loftie/i.test(line)), false);
});

test('each retailer has one return-fee line quoted from its own page', () => {
  const fees = RETURN_FACTS.filter((fact) => fact.part === 'fee');
  assert.deepEqual(fees.map((fact) => fact.retailer), ['Walmart', 'Amazon', 'Target', "Macy's", 'Best Buy']);
  for (const fact of fees) {
    assert.equal(fact.url.startsWith('https://'), true, fact.id);
    assert.equal(fact.quote.length > 0, true, fact.id);
    for (const figure of figuresIn(fact.detail)) {
      assert.equal(fact.quote.toLowerCase().includes(figure.toLowerCase()), true, `${fact.id}:${figure}`);
    }
  }
  assert.match(RETURN_FACTS.find((fact) => fact.id === 'amazon-fee')?.quote ?? '', /Free returns are available at over 10,000 locations/);
  assert.match(RETURN_FACTS.find((fact) => fact.id === 'macys-fee')?.quote ?? '', /\$9\.99 Return Shipping fee/);
  assert.match(RETURN_FACTS.find((fact) => fact.id === 'bestbuy-fee')?.quote ?? '', /\$45/);
  assert.match(RETURN_FACTS.find((fact) => fact.id === 'bestbuy-fee')?.quote ?? '', /15% of item purchase price/);
  assert.match(RETURN_FACTS.find((fact) => fact.id === 'walmart-fee')?.detail ?? '', /does not state a return fee/);
  assert.match(RETURN_FACTS.find((fact) => fact.id === 'target-fee')?.detail ?? '', /does not state a return fee/);
  assert.equal(returnFactsFor('Does Amazon say free returns are available?')[0]?.id, 'amazon-fee');
  assert.equal(returnFactsFor("What is the Macy's return shipping fee?")[0]?.id, 'macys-fee');
  assert.equal(returnFactsFor('What is the Best Buy restocking fee on a return?')[0]?.id, 'bestbuy-fee');
  const window = lookupPurchase('Walmart', '2026-12-15');
  assert.equal(window?.inside, true);
  assert.equal(window?.answer.includes('return fee'), false);
  assert.equal(window?.answer.includes('January 31, 2027'), true);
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

test('the returns calendar is the last days the page already states', async () => {
  const res = await returnsCalendar({ request: new Request('https://zo.fyi/returns.ics') } as Parameters<typeof returnsCalendar>[0]);
  assert.equal(res.headers.get('content-type'), 'text/calendar; charset=utf-8');
  const body = await res.text();
  assert.equal(body.startsWith('BEGIN:VCALENDAR'), true);
  assert.equal(body.includes('<!doctype html>'), false);
  const htmlRes = await onRequestGet({ request: new Request('https://zo.fyi/returns'), params: {} } as Parameters<typeof onRequestGet>[0]);
  const html = await htmlRes.text();
  assert.match(html, /href="\/returns\.ics"/);
  assert.equal(html.includes('January 31, 2027'), true);
  const events = returnCalendarEvents();
  assert.equal(events.length, 9);
  assert.equal(body, returnCalendarIcs());
  for (const event of events) {
    assert.equal(html.includes(event.when), true, event.id);
    assert.equal(body.includes(`DTSTART;VALUE=DATE:${event.date}`), true, event.id);
    assert.equal(body.includes(event.url), true, event.id);
    assert.equal(event.summary.includes(event.when), true, event.id);
  }
  assert.equal(body.includes('DTSTART;VALUE=DATE:20260201'), false);
  assert.equal(events.some((event) => event.id === 'bestbuy-decor' || event.id === 'bestbuy-active'), false);
});

test('a whole month inside the window leads with the stored last day', () => {
  const walmart = purchaseFromQuery('I bought a coat at Walmart in November 2026, when can I return it?');
  assert.equal(walmart?.answer.startsWith('January 31, 2027.'), true);
  const flipped = purchaseFromQuery('When can I return a coat I bought at Walmart in November 2026?');
  assert.equal(flipped?.answer.startsWith('January 31, 2027.'), true);
  const target = purchaseFromQuery('I bought shoes at Target in November 2026, what is the last day to return them?');
  assert.equal(target?.answer.includes('January 24, 2027'), true);
  assert.equal(target?.answer.includes('January 8, 2027'), true);
  assert.equal(target?.answer.startsWith('Target says Electronics'), true);
  const macys = purchaseFromQuery("I bought a coat at Macy's in November 2026, when can I return it?");
  assert.equal(macys?.answer.startsWith('January 31, 2027.'), true);
  const bestbuy = purchaseFromQuery('I bought headphones at Best Buy in November 2026, when can I return them?');
  assert.equal(bestbuy?.answer.startsWith('Most Best Buy purchases Jan. 15, 2027.'), true);
  assert.equal(bestbuy?.answer.includes('2,026'), false);
  const amazon = purchaseFromQuery('I bought a lamp on Amazon in November 2026, when can I return it?');
  assert.equal(amazon?.answer.startsWith('January 31, 2027.'), true);
  const apple = purchaseFromQuery('I bought an Apple laptop on Amazon in November 2026, when can I return it?');
  assert.equal(apple?.answer.startsWith('January 15, 2027.'), true);
  const dyson = purchaseFromQuery("I bought a Dyson at Macy's in November 2026, when can I return it?");
  assert.equal(dyson?.answer.includes('January 31, 2027'), false);
  const exact = purchaseFromQuery('I bought a coat at Walmart on November 15, 2026, when can I return it?');
  assert.equal(exact?.date, '2026-11-15');
  assert.equal(exact?.answer.startsWith('January 31, 2027.'), true);
  for (const found of [walmart, flipped, target, macys, bestbuy, amazon, apple, dyson, exact]) {
    const grounded = groundAnswer(found?.answer ?? '', undefined, found?.quote ?? '');
    assert.deepEqual(grounded.dropped, []);
  }
});

test('a partial month states the stored window and a month outside stays unanswered here', () => {
  const october = purchaseFromQuery('I bought headphones at Best Buy in October 2026, when can I return them?');
  assert.equal(october?.answer.includes('Oct. 30'), true);
  assert.equal(october?.answer.includes('Dec. 31'), true);
  assert.equal(october?.answer.startsWith('Most Best Buy purchases Jan. 15, 2027.'), false);
  const macys = purchaseFromQuery("I bought a coat at Macy's in October 2026, when can I return it?");
  assert.equal(macys?.answer.includes('October 5, 2026'), true);
  assert.equal(macys?.answer.includes('December 31, 2026'), true);
  assert.equal(macys?.answer.startsWith('January 31, 2027.'), false);
  const december = purchaseFromQuery('I bought shoes at Target in December 2026, what is the last day to return them?');
  assert.equal(december?.answer.includes('December 24, 2026'), true);
  assert.equal(december?.answer.startsWith('January 24, 2027'), false);
  assert.equal(purchaseFromQuery('I bought a coat at Walmart in September 2026, when can I return it?'), undefined);
  assert.equal(purchaseFromQuery('I bought a lamp on Amazon in October 2026, when can I return it?'), undefined);
});

test('missed holiday phrasings use the stored last day', () => {
  const now = new Date('2026-12-12T16:30:00Z');
  const rows = [
    ['Last day to return a Target purchase from December 2026', ['January 24, 2027', 'January 8, 2027']],
    ['How long do I have to return something I bought at Best Buy on Black Friday 2026', ['Jan. 15, 2027']],
    ['I got a gift from Target for Christmas, how long do I have to return it', ['January 24, 2027', 'January 8, 2027']],
    ['I bought headphones at Best Buy last week, what is the return deadline', ['Jan. 15, 2027']],
    ['Bought a TV on Cyber Monday 2026 at Amazon, what\'s the last day to return it?', ['January 31, 2027']],
    ['If I bought a jacket at Target in November 2026', ['January 24, 2027', 'January 8, 2027']],
    ['I ordered a toaster from Amazon yesterday, when does the return window close', ['January 31, 2027']],
    ['Walmart holiday returns deadline', ['January 31, 2027']],
    ['If I bought a coat at Walmart in November 2026', ['January 31, 2027']],
    ['Amazon holiday return deadline', ['January 31, 2027']],
    ['Target holiday returns last day', ['January 24, 2027', 'January 8, 2027']],
  ] as const;
  for (const [question, parts] of rows) {
    const found = purchaseFromQuery(question, now);
    assert.ok(found?.answer, question);
    for (const part of parts) assert.equal(found?.answer.includes(part), true, question);
    assert.equal(/2025 holiday season/i.test(found?.answer ?? ''), false, question);
    const grounded = groundAnswer(found?.answer ?? '', undefined, found?.quote ?? '');
    assert.deepEqual(grounded.dropped, [], question);
  }
  const exact = purchaseFromQuery('I bought a coat at Walmart on November 15, 2026, when can I return it?', now);
  assert.equal(exact?.answer.startsWith('January 31, 2027.'), true);
  assert.equal(purchaseFromQuery('I bought an Apple laptop at Amazon on December 5, 2026, what is the last day to return it?', now)?.answer.startsWith('January 15, 2027'), true);
  assert.equal(purchaseFromQuery("I bought a Dyson vacuum at Macy's on December 2, 2026, what is the last day to return it?", now)?.answer.includes('January 31, 2027'), false);
});

test('a 2026 holiday return policy leads with the stored window', () => {
  const questions = [
    ["What is Walmart's holiday return policy 2026?", 'October 1, 2026 through December 31, 2026'],
    ["What is Amazon's holiday return policy 2026?", '2026 holiday return window'],
    ["What is Target's holiday return policy 2026?", 'November 1 and December 24, 2026'],
    ["What is Macy's holiday return policy 2026?", 'October 5, 2026 to December 31, 2026'],
    ["What is Best Buy's holiday return policy 2026?", 'Oct. 30 through Dec. 31'],
  ] as const;
  for (const [question, lead] of questions) {
    const found = holidayPolicyFromQuery(question);
    assert.equal(found?.answer.includes(lead), true, question);
    assert.equal(found?.answer.toLowerCase().includes('2025 holiday season'), false, question);
    assert.equal(purchaseFromQuery(question), undefined, question);
    const grounded = groundAnswer(found?.answer ?? '', undefined, found?.quote ?? '');
    assert.deepEqual(grounded.dropped, [], question);
  }
});
