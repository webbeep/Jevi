import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { onRequestGet as cancelPage } from '../functions/cancel/[[path]].ts';
import { onRequestGet as howPage } from '../functions/how/[[path]].ts';
import { HOW_GAP, howSlug, storedHowCards } from '../server/howPage.ts';
import { landingPath } from '../server/pricePages.ts';
import { VENDOR_PAGES } from '../server/vendorCatalog.ts';

function context(path: string, params: { path?: string } = {}) {
  return { request: new Request(`https://zo.fyi${path}`), params } as Parameters<typeof howPage>[0];
}

function steps(html: string): string[] {
  return [...html.matchAll(/<li>([^<]*)<\/li>/g)].map((match) => match[1] ?? '');
}

function helpUrl(html: string): string {
  return html.match(/<a href="([^"]+)" rel="nofollow/)?.[1] ?? '';
}

test('cancel pages repeat the stored how card, or say the steps are not stored', async () => {
  for (const vendor of VENDOR_PAGES) {
    const cancel = await cancelPage(context(`/cancel/${vendor.id}`, { path: vendor.id }));
    assert.equal(cancel.status, 200, vendor.id);
    const cancelHtml = await cancel.text();
    const how = await howPage(context(`/how/${vendor.id}-cancel`, { path: `${vendor.id}-cancel` }));
    const howHtml = await how.text();
    assert.equal(how.status, 200, vendor.id);
    if (storedHowCards().some((card) => howSlug(card.product, card.procedure) === `${vendor.id}-cancel`)) {
      assert.deepEqual(steps(cancelHtml), steps(howHtml), vendor.id);
      assert.equal(helpUrl(cancelHtml), helpUrl(howHtml), vendor.id);
      assert.equal(cancelHtml.includes(HOW_GAP), false);
    } else {
      assert.equal(cancelHtml.includes(HOW_GAP), true, vendor.id);
      assert.equal(steps(cancelHtml).length, 0, vendor.id);
      assert.equal(howHtml.includes(HOW_GAP), true, vendor.id);
    }
  }
  const missing = await cancelPage(context('/cancel/not-a-vendor', { path: 'not-a-vendor' }));
  assert.equal(missing.status, 404);
});

test('the named cancel pages match their how twins and do not keep the old text', async () => {
  const twins = ['klaviyo', 'onepassword', 'calendly', 'spotify'] as const;
  for (const id of twins) {
    const cancel = await cancelPage(context(`/cancel/${id}`, { path: id }));
    const how = await howPage(context(`/how/${id}-cancel`, { path: `${id}-cancel` }));
    const cancelHtml = await cancel.text();
    const howHtml = await how.text();
    assert.deepEqual(steps(cancelHtml), steps(howHtml));
    assert.equal(helpUrl(cancelHtml), helpUrl(howHtml));
    assert.equal(steps(cancelHtml).length > 0, true);
  }
  const kit = await (await cancelPage(context('/cancel/kit', { path: 'kit' }))).text();
  assert.equal(kit.includes(HOW_GAP), true);
  assert.equal(/sparkloop|partner program|create a location|slide 1 of 3/i.test(kit), false);
});

test('off-task how pages no longer quote a different task', async () => {
  const gaps = [
    ['sentry-cancel', /profil/i],
    ['sentry-downgrade', /client keys|dsn/i],
    ['close-downgrade', /reassign/i],
    ['pipedrive-downgrade', /continue to cancel/i],
    ['helpscout-downgrade', /permanently delete/i],
    ['microsoft365-downgrade', /services &amp; subscriptions/i],
    ['teams-downgrade', /product key/i],
    ['workspace-downgrade', /partner sales console/i],
  ] as const;
  for (const [slug, banned] of gaps) {
    const res = await howPage(context(`/how/${slug}`, { path: slug }));
    const html = await res.text();
    assert.equal(res.status, 200, slug);
    assert.equal(html.includes(HOW_GAP), true, slug);
    assert.equal(banned.test(html), false, slug);
  }
  const close = await (await howPage(context('/how/close-cancel', { path: 'close-cancel' }))).text();
  assert.match(close, /Cancel account/);
  assert.equal(/reassign the removed user/i.test(close), false);
  const bitbucket = await (await howPage(context('/how/bitbucket-downgrade', { path: 'bitbucket-downgrade' }))).text();
  assert.match(bitbucket, /Plan details/);
  assert.equal(/installation directory/i.test(bitbucket), false);
  const intercom = await (await howPage(context('/how/intercom-downgrade', { path: 'intercom-downgrade' }))).text();
  assert.match(intercom, /Change plan/);
  assert.equal(/Remove Teammate/i.test(intercom), false);
  const password = await (await howPage(context('/how/onepassword-downgrade', { path: 'onepassword-downgrade' }))).text();
  assert.match(password, /Switch plan/);
  assert.equal(/app catalog/i.test(password), false);
});

test('the how index lists stored pages and skips pages that say the steps are not stored', async () => {
  const res = await howPage(context('/how', {}));
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.equal(html.includes(HOW_GAP), false);
  const hrefs = [...html.matchAll(/href="(\/how\/[^"]+)"/g)].map((match) => match[1]);
  const stored = new Set(storedHowCards().map((card) => `/how/${howSlug(card.product, card.procedure)}`));
  assert.equal(hrefs.length, stored.size);
  for (const href of hrefs) assert.equal(stored.has(href), true, href);
  assert.equal(hrefs.includes('/how/sentry-cancel'), false);
  assert.equal(hrefs.includes('/how/klaviyo-cancel'), true);
  const home = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  const noscript = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const llms = readFileSync(new URL('../functions/llms.txt.ts', import.meta.url), 'utf8');
  const sitemap = readFileSync(new URL('../functions/sitemap.ts', import.meta.url), 'utf8');
  assert.match(home, /href="\/how"/);
  assert.match(noscript, /href="\/how"/);
  assert.match(llms, /\/how\)/);
  assert.match(sitemap, /'\/how'/);
  assert.equal(landingPath('/how'), '/how');
  assert.equal(landingPath('/how/klaviyo-cancel'), '/how/*');
});
