import assert from 'node:assert/strict';
import { test } from 'node:test';
import { citedBuyingLink, plainVendorUrl, vendorClickScript } from '../shared/vendorLink.ts';

test('affiliate parameters are removed and the path stays', () => {
  assert.equal(
    plainVendorUrl('https://www.asana.com/pricing?tag=zo&utm_source=zo&plan=starter'),
    'https://www.asana.com/pricing?plan=starter',
  );
  assert.equal(plainVendorUrl('javascript:alert(1)'), undefined);
});

test('a cited dollar links to the vendor and a range or a name does not', () => {
  const card = {
    title: 'Asana Starter',
    body: [
      { type: 'hero' as const, value: '$13.49', unit: '/ month' },
      { type: 'citations' as const, refs: [1] },
    ],
  };
  const link = citedBuyingLink(card, [{ url: 'https://asana.com/pricing?utm_source=zo' }]);
  assert.equal(link?.url, 'https://asana.com/pricing');
  assert.equal(link?.vendor, 'asana.com');
  const range = {
    title: 'Phones',
    body: [
      { type: 'hero' as const, value: '$799–$899' },
      { type: 'citations' as const, refs: [1] },
    ],
  };
  assert.equal(citedBuyingLink(range, [{ url: 'https://www.apple.com/iphone/' }]), undefined);
  const fact = {
    title: 'France',
    body: [
      { type: 'hero' as const, value: 'Paris' },
      { type: 'citations' as const, refs: [1] },
    ],
  };
  assert.equal(citedBuyingLink(fact, [{ url: 'https://en.wikipedia.org/wiki/Paris' }]), undefined);
});

test('the price-page beacon names the slug and the host', () => {
  const script = vendorClickScript('slack-pro', 'slack.com');
  assert.equal(script.includes('slack-pro'), true);
  assert.equal(script.includes('slack.com'), true);
  assert.equal(script.includes('utm_'), false);
  assert.equal(script.includes('<script'), true);
});
