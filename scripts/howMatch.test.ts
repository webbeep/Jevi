import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findHowCard, howKey, routeHow } from '../server/howMatch.ts';
import { OFFICIAL_DECK } from '../server/officialDeckData.ts';
import { serveCachedHow } from '../server/officialDeck.ts';
import type { Send } from '../server/sse.ts';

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

test('a sibling product does not use the parent card', () => {
  assert.equal(howKey('How do I cancel Dropbox Sign?')?.label, 'Dropbox Sign');
  assert.equal(findHowCard('How do I cancel Dropbox Sign?', cards), undefined);
  const sign = routeHow('How do I cancel Dropbox Sign?', OFFICIAL_DECK);
  assert.equal(sign?.kind, 'missing');
  if (sign?.kind === 'missing') assert.equal(sign.text, 'No stored steps for Dropbox Sign cancel.');
  assert.deepEqual(howKey('How do I cancel Dropbox?'), { product: 'dropbox', procedure: 'cancel' });
  assert.deepEqual(howKey('How do I cancel YouTube Premium?'), { product: 'youtube', procedure: 'cancel' });
  assert.equal(howKey('How do I cancel YouTube Music?')?.label, 'YouTube Music');
  const plain = routeHow('How do I cancel Figma?', OFFICIAL_DECK);
  assert.equal(plain?.kind, 'card');
  if (plain?.kind === 'card') {
    assert.equal(plain.card.sources.some((source) => source.url.includes('360046216313')), true);
    assert.equal(plain.card.sources.some((source) => /plugin/i.test(`${source.url} ${source.title}`)), false);
  }
  const plugin = routeHow('How do I cancel a Figma Community plugin subscription?', OFFICIAL_DECK);
  assert.equal(plugin?.kind, 'missing');
});

const PRIOR = [
  ['How do I cancel Dropbox?', 'dropbox', 'cancel', 'help.dropbox.com/plans/downgrade-dropbox-individual-plans', 'Cancel plan'],
  ['How do I cancel YouTube Premium?', 'youtube', 'cancel', 'support.google.com/youtube/answer/6308278', 'Yes, cancel'],
  ['How do I set Chrome as my default browser?', 'chrome', 'default-browser', 'support.google.com/chrome/answer/95417', 'Windows 11'],
  ['How do I turn off notifications on Android?', 'android', 'notifications-off', 'support.google.com/android/answer/9079661', 'Turn the app\'s notifications on or off'],
  ['How do I change notification settings on Windows?', 'windows', 'notifications-change', 'support.microsoft.com/en-us/windows/experience/notifications-and-do-not-disturb-in-windows', 'Select Start > Settings > System > Notifications'],
] as const;

test('the five prior losses match the stored product, verb, and steps', async () => {
  for (const [question, product, procedure, url, step] of PRIOR) {
    const route = routeHow(question, OFFICIAL_DECK);
    assert.equal(route?.kind, 'card', question);
    if (route?.kind !== 'card') continue;
    assert.equal(route.card.product, product);
    assert.equal(route.card.procedure, procedure);
    assert.equal(route.card.sources.some((source) => source.url.includes(url)), true);
    assert.equal(route.card.sources.some((source) => source.url.toLowerCase().includes('sign')), false);
    const steps = route.card.sources.flatMap((source) => source.groups.flatMap((group) => [group.label ?? '', ...group.steps])).join('\n');
    assert.match(steps, new RegExp(step.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    const events: { event: string; data: { node?: { type?: string; text?: string; items?: { title: string }[]; tabs?: { label: string; children: { type: string; items: { title: string }[] }[] } } } }[] = [];
    const send: Send = (event, data) => { events.push({ event, data: data as never }); };
    assert.equal(await serveCachedHow(send, question, 0), true);
    const quoted = events.flatMap((item) => {
      const node = item.data.node;
      if (!node) return [];
      if (node.type === 'steps') return (node.items ?? []).map((line) => line.title);
      if (node.type === 'tabs') return (node.tabs ?? []).flatMap((tab) => [tab.label, ...tab.children.flatMap((child) => child.items.map((line) => line.title))]);
      return [];
    }).join('\n');
    assert.match(quoted, new RegExp(step.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
});
