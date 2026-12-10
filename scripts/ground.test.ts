import assert from 'node:assert/strict';
import { test } from 'node:test';
import { figuresIn, groundAnswer, quoteAround, unspliceQuote } from '../shared/ground.ts';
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
