import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findHowCard, howKey } from '../server/howMatch.ts';

const cards = [
  { product: 'netflix', procedure: 'cancel' },
  { product: 'netflix', procedure: 'pause' },
  { product: 'spotify', procedure: 'cancel' },
  { product: 'youtube', procedure: 'cancel' },
  { product: 'dropbox', procedure: 'cancel' },
  { product: 'android', procedure: 'notifications-off' },
  { product: 'windows', procedure: 'notifications-change' },
  { product: 'chrome', procedure: 'default-browser' },
  { product: 'iphone', procedure: 'dark-mode' },
];

test('a paraphrase hits the same card, and a different product does not', () => {
  assert.deepEqual(howKey('How do I end my Netflix membership?'), { product: 'netflix', procedure: 'cancel' });
  assert.deepEqual(howKey('How do I cancel Netflix?'), howKey('How can I end my Netflix membership?'));
  assert.equal(findHowCard('How do I cancel Spotify?', cards)?.product, 'spotify');
  assert.notEqual(findHowCard('How do I end my Netflix membership?', cards)?.product, 'spotify');
  assert.equal(findHowCard('How do I pause Netflix?', cards)?.procedure, 'pause');
  assert.deepEqual(howKey('How do I disable notifications on my Android phone?'), { product: 'android', procedure: 'notifications-off' });
  assert.deepEqual(howKey('Steps to make Chrome the default browser'), { product: 'chrome', procedure: 'default-browser' });
  assert.equal(howKey('What is the Slack Pro price per user per month?'), undefined);
  assert.equal(howKey('How do I cancel my subscription?'), undefined);
  assert.deepEqual(howKey('Close my Klaviyo account'), { product: 'klaviyo', procedure: 'cancel' });
});
