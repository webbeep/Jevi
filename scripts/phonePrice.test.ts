import assert from 'node:assert/strict';
import { test } from 'node:test';
import { casePage, citePhoneNode, launchPrice, newPriceRange, pageKept, phonePriceIn, retailNewPrice } from '../server/phonePrice.ts';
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

const news = '<a>Galaxy S25 Ultra</a> starts at $1,299.99 with storage capacity options of 256GB, 512GB, and 1TB. '
  + '<a>Galaxy S25+</a> starts at $999.99 with 256GB and 512GB storage options. '
  + '<a>Galaxy S25</a> starts at $799.99 with 128GB and 256 GB options.';
const pixelNews = 'Pixel 9, Pixel 9 Pro, and Pixel 9 Pro XL are all available for pre-order today starting at $799, $999, and $1099.';

test('a discontinued phone uses the newsroom launch price for that model', () => {
  assert.equal(launchPrice(news, 'galaxy s25', '128gb'), 799.99);
  assert.equal(launchPrice(news, 'galaxy s25 ultra', '256gb'), 1299.99);
  assert.equal(launchPrice(news, 'galaxy s25 ultra', '512gb'), undefined);
  assert.equal(launchPrice(pixelNews, 'pixel 9', '128gb'), 799);
});

test('a retailer price is new, titled for this model, and sold by that retailer', () => {
  const bestBuy = '<title>Samsung - Galaxy S25 128GB (Unlocked) - Navy</title> Your price for this item is $699.99';
  assert.deepEqual(retailNewPrice(bestBuy, 'https://www.bestbuy.com/site/samsung-galaxy-s25-128gb-unlocked-navy/6612706.p', 'galaxy s25'), { amount: 699.99, seller: 'Best Buy' });
  const refurbished = '<title>Samsung - Refurbished Excellent - Galaxy S25 Ultra 256GB (Unlocked) - Titanium Black</title> "customerPrice":1099.99';
  assert.equal(retailNewPrice(refurbished, 'https://www.bestbuy.com/site/samsung-refurbished-galaxy-s25-ultra/6612723.p', 'galaxy s25 ultra'), undefined);
  const gone = '<title>Google - Pixel 9 128GB (Unlocked) - Porcelain</title> This item is no longer available in new condition. "customerPrice":569.99';
  assert.equal(retailNewPrice(gone, 'https://www.bestbuy.com/product/google-pixel-9-128gb-unlocked-porcelain/J39TC87LCG', 'pixel 9'), undefined);
  const phoneCase = '<title>Google Pixel 9 Pro Case</title> Your price for this item is $29.99';
  assert.equal(retailNewPrice(phoneCase, 'https://www.bestbuy.com/site/google-pixel-9-pro-case/123.p', 'pixel 9'), undefined);
  assert.equal(casePage('https://store.google.com/us/product/pixel_9_pro_phone_case', 'Pixel 9 Pro Phone Case'), true);
  const thirdParty = '<title>Samsung Galaxy S25 Cell Phone, 128GB, Unlocked</title> Sold by: Evergreen Renew Tech LLC $699.99 Ships from and sold by Amazon.com on a different item.';
  assert.equal(retailNewPrice(thirdParty, 'https://www.amazon.com/dp/B0DP3FP5P3', 'galaxy s25'), undefined);
  const amazon = '<title>Samsung Galaxy S25 Cell Phone, 128GB, Unlocked</title> Ships from and sold by Amazon.com "customerPrice":689.00';
  assert.deepEqual(retailNewPrice(amazon, 'https://www.amazon.com/dp/B0EXAMPLE', 'galaxy s25'), { amount: 689, seller: 'Amazon' });
  const ultraPage = '<title>Samsung - Galaxy S25 Ultra 256GB (Unlocked) - Titanium Gray</title> Your price for this item is $1,049.99';
  assert.equal(retailNewPrice(ultraPage, 'https://www.bestbuy.com/site/samsung-galaxy-s25-ultra-256gb-unlocked-titanium-gray/6612724.p', 'galaxy s25'), undefined);
});

test('a phone the maker no longer sells leads with the launch price and one labeled retailer price', () => {
  const rows: SearchResult[] = [
    {
      title: 'Samsung Galaxy S25',
      url: 'https://news.samsung.com/us/samsung-galaxy-s25-series-sets-standard-of-ai-phone-true-ai-companion-unpacked2025/',
      snippet: 'Launch MSRP $799.99.',
      domain: 'news.samsung.com',
      engines: ['web'],
    },
    {
      title: 'Samsung Galaxy S25',
      url: 'https://www.bestbuy.com/site/samsung-galaxy-s25-128gb-unlocked-navy/6612706.p',
      snippet: 'Best Buy new $699.99.',
      domain: 'bestbuy.com',
      engines: ['web'],
    },
  ];
  const card = citePhoneNode('What is the Samsung Galaxy S25 128GB unlocked starting price in the US?', rows, {
    type: 'text',
    text: 'Sold out.',
  });
  assert.equal(card.type, 'stack');
  if (card.type !== 'stack') return;
  const hero = card.children.find((child) => child.type === 'hero');
  const text = card.children.find((child) => child.type === 'text');
  const tile = card.children.find((child) => child.type === 'tile');
  assert.equal(hero?.type === 'hero' && hero.value, '$799.99');
  assert.equal(text?.type === 'text' && text.text, 'Samsung no longer sells the Galaxy S25 new. Launch price was $799.99.');
  assert.equal(tile?.type === 'tile' && tile.label, 'Best Buy, new');
  assert.equal(tile?.type === 'tile' && tile.value, '$699.99');
  assert.equal(JSON.stringify(card).includes('case'), false);
});

test('two new retailer prices become a range and the launch price stays the hero', () => {
  let seed = 4;
  const next = () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 20; i++) {
    const low = Math.round(450 + next() * 120);
    const high = low + 15 + Math.round(next() * 80);
    assert.deepEqual(newPriceRange([high, low, low]), { low, high });
    const rows: SearchResult[] = [
      {
        title: 'Google Pixel 9',
        url: 'https://blog.google/products-and-platforms/devices/pixel/google-pixel-9-pro-xl/',
        snippet: 'Launch MSRP $799.',
        domain: 'blog.google',
        engines: ['web'],
      },
      {
        title: 'Google Pixel 9',
        url: 'https://www.bestbuy.com/site/google-pixel-9/1.p',
        snippet: `Best Buy new $${low}.`,
        domain: 'bestbuy.com',
        engines: ['web'],
      },
      {
        title: 'Google Pixel 9',
        url: 'https://www.amazon.com/dp/B0D7HVCD8R',
        snippet: `Amazon new $${high}.`,
        domain: 'amazon.com',
        engines: ['web'],
      },
    ];
    const card = citePhoneNode('What is the unlocked Google Pixel 9 price in the US?', rows, { type: 'text', text: 'Sold out.' });
    assert.equal(card.type, 'stack');
    if (card.type !== 'stack') return;
    const hero = card.children.find((child) => child.type === 'hero');
    const text = card.children.find((child) => child.type === 'text');
    const tile = card.children.find((child) => child.type === 'tile');
    assert.equal(hero?.type === 'hero' && hero.value, '$799');
    assert.equal(text?.type === 'text' && text.text, 'Google no longer sells the Pixel 9 new. Launch price was $799.');
    assert.equal(tile?.type === 'tile' && tile.label, 'New, unlocked');
    assert.equal(tile?.type === 'tile' && tile.value.includes('–'), true);
  }
  const marketplace = '<title>Google Pixel 9 128GB Unlocked</title> Sold by: Techrific Deals $557.95';
  assert.equal(retailNewPrice(marketplace, 'https://www.walmart.com/ip/10437850289', 'pixel 9'), undefined);
});
