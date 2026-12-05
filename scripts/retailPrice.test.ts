import assert from 'node:assert/strict';
import { test } from 'node:test';
import { askedModel, retailPriceRow } from '../server/brandPrice.ts';

test('a new phone price is that model, not a renewed listing or the next one', () => {
  assert.equal(askedModel('What is the Google Pixel 9 128GB unlocked starting price in the US?'), 'pixel 9');
  assert.equal(askedModel('Samsung Galaxy S25 Ultra 256GB unlocked'), 'galaxy s25 ultra');
  assert.equal(retailPriceRow('Pixel 9 128GB unlocked price', { title: 'Pixel 9a', url: 'https://store.google.com/product/pixel_9a' }), false);
  assert.equal(retailPriceRow('Galaxy S25 128GB price', { title: 'Galaxy S25', url: 'https://www.samsung.com/us/smartphones/galaxy-s-series/certified-re-newed-store/buy/' }), false);
  assert.equal(retailPriceRow('Galaxy S25 Ultra 256GB price', { title: 'Galaxy S26 Ultra', url: 'https://www.samsung.com/us/smartphones/galaxy-s26-ultra/buy/' }), false);
  assert.equal(retailPriceRow('iPhone 16 Pro 128GB price', { title: 'Refurbished iPhone 16 Pro', url: 'https://www.apple.com/shop/product/refurbished-iphone-16-pro' }), false);
  assert.equal(retailPriceRow('iPhone 16 128GB price', { title: 'iPhone 16 Pro', url: 'https://www.apple.com/iphone-16-pro/' }), false);
  assert.equal(retailPriceRow('Galaxy S25 128GB price', { title: 'Galaxy S25', url: 'https://www.samsung.com/us/smartphones/galaxy-s25/buy/' }), true);
  assert.equal(retailPriceRow('Galaxy S25 128GB price', { title: 'Galaxy S25', url: 'https://www.samsung.com/ca/smartphones/galaxy-s25/buy/' }), false);
  assert.equal(retailPriceRow('Pixel 9 128GB unlocked price', { title: 'Pixel 9', url: 'https://www.plug.tech/pixel-9' }), false);
  assert.equal(retailPriceRow('iPhone 16 128GB price', { title: 'iPhone 16', url: 'https://www.apple.com/us/shop/buy-iphone/iphone-16' }), true);
  assert.equal(retailPriceRow('Slack Pro price', { title: 'Slack pricing', url: 'https://slack.com/pricing' }), true);
  assert.equal(retailPriceRow('Galaxy S25 128GB unlocked price', { title: 'Galaxy S25', url: 'https://www.walmart.com/ip/galaxy-s25' }), false);
  assert.equal(retailPriceRow('Pixel 9 128GB unlocked price', { title: 'Pixel 9', url: 'https://www.backmarket.com/pixel-9' }), false);
  assert.equal(retailPriceRow('iPhone 16 128GB unlocked price', { title: 'iPhone 16', url: 'https://www.ebay.com/itm/123' }), false);
});
