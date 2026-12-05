import assert from 'node:assert/strict';
import { test } from 'node:test';
import { citePhoneNode, pageKept, phonePriceIn } from '../server/phonePrice.ts';
import type { SearchResult } from '../shared/types.ts';

const iphone = 'What is the iPhone 16 128GB unlocked starting price in the US?';
const catalog = '{"price":{"fullPrice":829.00},"name":"iPhone 16 128GB Black"}{"price":{"fullPrice":929.00},"name":"iPhone 16 256GB Black"} currentPrice":{"raw_amount":"799.00"},"cppProduct":"ATT_IPHONE16" Connect to any carrier later <span class="current_price">$829.00</span>';

test('maker full price is the unlocked price, not the carrier price', () => {
  assert.deepEqual(phonePriceIn(catalog, 'iphone 16', '128gb'), { msrp: 829 });
  assert.equal(phonePriceIn(catalog, 'iphone 16', '256gb')?.msrp, 929);
  assert.equal(phonePriceIn('iPhone 16 Pro Max starts at $1,199. iPhone 16 Pro starts at $999.', 'iphone 16 pro', '128gb')?.msrp, 999);
  assert.equal(phonePriceIn('iPhone 16 Pro starts at $999.', 'iphone 16 pro', '256gb'), undefined);
  assert.equal(phonePriceIn('Galaxy S25 Unlocked 128GB Navy $799.99 or 33.34/mo. 256GB $899.99', 'galaxy s25', '128gb')?.msrp, 799.99);
  assert.equal(phonePriceIn('Storage 256GB $1,299.99 512GB $1,419.99 Galaxy S25 Ultra', 'galaxy s25 ultra', '256gb')?.msrp, 1299.99);
  const sale = '{"price":{"fullPrice":829.00},"name":"iPhone 16 128GB Black"} Connect to any carrier later <span class="current_price">$799.00</span>';
  assert.deepEqual(phonePriceIn(sale, 'iphone 16', '128gb'), { msrp: 829, sale: 799 });
});

test('a redirect onto a different model is not the price page', () => {
  assert.equal(pageKept('iphone 16', 'https://www.apple.com/shop/buy-iphone/iphone-16'), true);
  assert.equal(pageKept('iphone 16', 'https://www.apple.com/iphone-16-pro/'), false);
  assert.equal(pageKept('iphone 16 pro', 'https://www.apple.com/newsroom/2024/09/apple-debuts-iphone-16-pro-and-iphone-16-pro-max/'), true);
  assert.equal(pageKept('iphone 16 pro', 'https://www.apple.com/iphone'), false);
  assert.equal(pageKept('galaxy s25', 'https://www.samsung.com/us/smartphones/galaxy-s25/'), true);
  assert.equal(pageKept('galaxy s25', 'https://www.samsung.com/us/smartphones/galaxy-s26/buy/'), false);
  assert.equal(pageKept('pixel 9', 'https://store.google.com/category/phones'), false);
  assert.equal(pageKept('pixel 9', 'https://store.google.com/product/pixel_9a'), false);
});

test('the hero is the maker MSRP and the first line starts with it', () => {
  const row: SearchResult = {
    title: 'Apple iPhone 16',
    url: 'https://www.apple.com/shop/buy-iphone/iphone-16',
    snippet: 'Unlocked MSRP $829.',
    domain: 'apple.com',
    engines: ['web'],
  };
  const card = citePhoneNode(iphone, [row], {
    type: 'stack',
    children: [
      { type: 'hero', value: '$491', caption: 'Good condition, 133 sold' },
      { type: 'tile', label: 'eBay', value: '$491' },
      { type: 'text', text: 'Walmart has it for $679.99.' },
    ],
  });
  assert.equal(card.type, 'stack');
  if (card.type !== 'stack') return;
  const hero = card.children.find((child) => child.type === 'hero');
  const text = card.children.find((child) => child.type === 'text');
  assert.equal(hero?.type === 'hero' && hero.value, '$829');
  assert.equal(text?.type === 'text' && text.text.startsWith('$829'), true);
  assert.equal(text?.type === 'text' && text.text.includes('679'), false);
  assert.equal(card.children.some((child) => child.type === 'tile'), false);
  assert.equal(JSON.stringify(card).includes('799'), false);
});

test('a phone card keeps the hero dollar and drops every other price', () => {
  const card = citePhoneNode('What is the Samsung Galaxy S25 Ultra 256GB unlocked starting price in the US?', [], {
    type: 'stack',
    children: [
      { type: 'hero', value: '$1,299.99', caption: 'was $1,419.99' },
      { type: 'tile', label: 'Trade-in', value: '$898.44' },
      { type: 'stat', label: 'Storage', value: '$599.99' },
      { type: 'text', text: 'Also $1,050.31 with a carrier credit.' },
    ],
  });
  assert.equal(JSON.stringify(card).includes('898'), false);
  assert.equal(JSON.stringify(card).includes('599'), false);
  assert.equal(JSON.stringify(card).includes('1,050'), false);
  assert.equal(JSON.stringify(card).includes('1,419'), false);
  assert.match(JSON.stringify(card), /\$1299\.99/);
});
