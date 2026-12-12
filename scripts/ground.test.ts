import assert from 'node:assert/strict';
import { test } from 'node:test';
import { figuresIn, groundAnswer, quoteAround, unspliceQuote, withQuotes } from '../shared/ground.ts';
import { askedPage, askedPages } from '../shared/questionPage.ts';

const PAGE = 'Effective August 18, 2026, a Peacock Select monthly subscription is now $8.99/month (up from $7.99).';

test('a figure stays only when the page contains it, with that slice as the quote', () => {
  const text = 'Peacock Select monthly: the price in force as of August 18, 2026 is $8.99. The original price on that page is $7.99. https://www.peacocktv.com/help/article/price-increase Checked Dec 9, 2026.';
  const grounded = groundAnswer(text, '$8.99', PAGE);
  assert.equal(grounded.dropped.includes('Dec 9, 2026'), true);
  assert.equal(grounded.text.includes('Dec 9, 2026'), false);
  assert.equal(grounded.text.includes('https://www.peacocktv.com/help/article/price-increase'), true);
  assert.equal(grounded.hero, '$8.99');
  for (const item of grounded.quotes) {
    assert.equal(PAGE.toLowerCase().includes(item.quote.toLowerCase()), true);
    assert.equal(item.quote.toLowerCase().includes(item.figure.toLowerCase()), true);
    assert.equal(grounded.text.includes(`“${item.quote}”`), true);
    assert.equal(grounded.text.includes(`(“${item.quote}”)`), false);
  }
  assert.equal(grounded.text.includes('$8.99 (“'), false);
  assert.match(grounded.text, /\$8\.99\./);
  const shown = figuresIn(grounded.text.replace(/“[^”]*”/g, ''));
  for (const figure of shown) {
    assert.equal(PAGE.toLowerCase().includes(figure.toLowerCase()), true, figure);
  }
});

test('a stored blockquote is the quoted span, and the checked date stays outside it', () => {
  const squarespace = 'Publish your personal or business website with the essentials. $25/mo';
  const basic = groundAnswer(
    'Squarespace lists Basic at $25/mo. Checked 2026-12-11.',
    undefined,
    `${squarespace}\nChecked 2026-12-11.`,
  );
  assert.equal(basic.text.includes(`“${squarespace}”`), true);
  assert.equal(basic.text.includes('“Checked'), false);
  assert.match(basic.text, /Checked 2026-12-11/);
  const apple = 'Apple-branded products purchased during this period have a slightly shorter window, with returns accepted through January 15, 2027.';
  const amazon = groundAnswer(
    'Amazon says Apple-branded products purchased during this period have returns accepted through January 15, 2027.',
    undefined,
    apple,
  );
  const spans = [...amazon.text.matchAll(/“([^”]*)”/g)].map((match) => match[1]);
  assert.deepEqual(spans, [apple]);
  const walmart = 'Most eligible items purchased in a Walmart store or on Walmart.com from October 1, 2026 through December 31, 2026 qualify for an extended holiday return period through January 31, 2027.';
  const bought = groundAnswer('Walmart says eligible items can be returned through January 31, 2027.', undefined, walmart);
  const boughtSpans = [...bought.text.matchAll(/“([^”]*)”/g)].map((match) => match[1]);
  assert.deepEqual(boughtSpans, [walmart]);
});

test('a long stored quote is the quoted span', () => {
  const quote = `Offer valid. ${'word '.repeat(180)}MSRP of $2,205 down to $1,544. Discount automatically applied at checkout`;
  assert.ok(quote.length > 900);
  const grounded = groundAnswer('Leesa says the bundle is down to $1,544.', undefined, quote);
  const spans = [...grounded.text.matchAll(/“([^”]*)”/g)].map((match) => match[1]);
  assert.deepEqual(spans, [quote]);
  const answer = 'January 31, 2027. Amazon says most items can be returned until January 31, 2027. Amazon says Apple-branded products purchased during this period have returns accepted through January 15, 2027.';
  const extra = groundAnswer(answer, undefined, `${'For the 2026 holiday season, most items purchased between November 1 and December 31 can be returned until January 31, 2027.'}\n${'Apple-branded products purchased during this period have a slightly shorter window, with returns accepted through January 15, 2027.'}`);
  const kept = withQuotes(extra.text, ['For the 2026 holiday season, most items purchased between November 1 and December 31 can be returned until January 31, 2027.']);
  assert.equal(kept.startsWith(answer), true);
  const keptSpans = [...kept.matchAll(/“([^”]*)”/g)].map((match) => match[1]);
  assert.deepEqual(keptSpans, ['For the 2026 holiday season, most items purchased between November 1 and December 31 can be returned until January 31, 2027.']);
});

test('a long page keeps a window around the figure', () => {
  const page = `${'word '.repeat(200)}$8.99 ${'tail '.repeat(200)}`;
  const grounded = groundAnswer('The price is $8.99.', undefined, page);
  const spans = [...grounded.text.matchAll(/“([^”]*)”/g)].map((match) => match[1]);
  assert.equal(spans.length, 1);
  assert.ok((spans[0]?.length ?? 0) < 200);
  assert.equal(spans[0]?.includes('$8.99'), true);
});

test('a missing figure is dropped and not given a quote', () => {
  const grounded = groundAnswer('The fee is $4.50.', '$4.50', 'The listed price is $8.99.');
  assert.deepEqual(grounded.dropped, ['$4.50']);
  assert.equal(grounded.hero, undefined);
  assert.equal(grounded.quotes.length, 0);
  assert.equal(grounded.text.includes('$4.50'), false);
  assert.equal(quoteAround('The listed price is $8.99.', '$4.50'), undefined);
});

test('a parenthetical quote does not split the sentence that states the figure', () => {
  const broken = 'Leesa says 25% (“valid for items purchased separately. 25% Off Mattresses Discount automatically”) Off Furniture. Discount automatically applied to furniture.';
  const plain = unspliceQuote(broken);
  assert.equal(plain, 'Leesa says 25% Off Furniture. Discount automatically applied to furniture.');
  assert.equal(plain.includes('(“'), false);
});

test('each plan and superseded item has a question page', () => {
  const pages = askedPages();
  assert.equal(pages.length, 25 + 16 + 1);
  const shipping = askedPage('usps-2027-shipping');
  assert.ok(shipping);
  assert.equal(shipping.question.includes('January 17, 2027'), true);
  assert.equal(shipping.answer.includes('5.9 percent'), true);
  assert.equal(shipping.answer.includes('$0.82'), false);
  const slugs = new Set(pages.map((page) => page.slug));
  assert.equal(slugs.size, pages.length);
  const peacock = askedPage('price-peacock-select-monthly');
  assert.ok(peacock);
  assert.equal(peacock.question, 'What is the Peacock Select monthly price as of August 18, 2026?');
  assert.equal(peacock.answer.includes('$8.99'), true);
  const rule = askedPage('rule-impact-aid');
  assert.ok(rule);
  assert.equal(rule.question, 'What is in force for Impact Aid programs?');
  assert.equal(figuresIn(peacock.question).every((figure) => peacock.answer.includes(figure) || figure === '2026'), true);
});
