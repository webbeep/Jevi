import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { onRequestGet as cancelPage } from '../functions/cancel/[[path]].ts';
import { onRequestPost as howSource } from '../functions/api/how-source.ts';
import { onRequestGet as howPage } from '../functions/how/[[path]].ts';
import { EVENT_NAMES, noteHowSource } from '../server/auth/events.ts';
import { HOW_GAP, howSlug, storedHowCards } from '../server/howPage.ts';
import { landingPath } from '../server/pricePages.ts';
import type { Env } from '../server/util.ts';
import { VENDOR_PAGES } from '../server/vendorCatalog.ts';
import { d1Prepare } from './d1mem.ts';

function context(path: string, params: { path?: string } = {}) {
  return { request: new Request(`https://zo.fyi${path}`), params } as Parameters<typeof howPage>[0];
}

function steps(html: string): string[] {
  return [...html.matchAll(/<li>([^<]*)<\/li>/g)].map((match) => (match[1] ?? '').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>'));
}

function helpUrl(html: string): string {
  return (html.match(/<a href="([^"]+)" rel="nofollow/)?.[1] ?? '').replace(/&amp;/g, '&');
}

test('stored cancel pages redirect and empty ones are not indexed', async () => {
  let redirected = 0;
  let empty = 0;
  for (const vendor of VENDOR_PAGES) {
    const cancel = await cancelPage(context(`/cancel/${vendor.id}`, { path: vendor.id }));
    const stored = storedHowCards().some((card) => howSlug(card.product, card.procedure) === `${vendor.id}-cancel`);
    if (stored) {
      redirected += 1;
      assert.equal(cancel.status, 301, vendor.id);
      assert.equal(cancel.headers.get('location'), `https://zo.fyi/how/${vendor.id}-cancel`);
      assert.equal((await cancel.text()).includes('rel="canonical"'), false);
    } else {
      empty += 1;
      assert.equal(cancel.status, 200, vendor.id);
      assert.equal(cancel.headers.get('x-robots-tag'), 'noindex');
      const html = await cancel.text();
      assert.equal(html.includes(HOW_GAP), true, vendor.id);
      assert.equal(html.includes('rel="canonical"'), false, vendor.id);
      assert.match(html, /noindex/);
    }
  }
  assert.equal(redirected > 0, true);
  assert.equal(empty > 0, true);
  const missing = await cancelPage(context('/cancel/not-a-vendor', { path: 'not-a-vendor' }));
  assert.equal(missing.status, 404);
  const sitemap = readFileSync(new URL('../functions/sitemap.ts', import.meta.url), 'utf8');
  assert.equal(sitemap.includes('/cancel/'), false);
});

test('the named cancel pages redirect to the how twin', async () => {
  for (const id of ['klaviyo', 'onepassword', 'calendly', 'spotify'] as const) {
    const cancel = await cancelPage(context(`/cancel/${id}`, { path: id }));
    assert.equal(cancel.status, 301);
    assert.equal(cancel.headers.get('location'), `https://zo.fyi/how/${id}-cancel`);
    const howHtml = await (await howPage(context(`/how/${id}-cancel`, { path: `${id}-cancel` }))).text();
    assert.equal(steps(howHtml).length > 0, true);
    assert.equal(/[?&](?:aff|affiliate|ref|utm_)/i.test(helpUrl(howHtml)), false);
  }
  const kit = await cancelPage(context('/cancel/kit', { path: 'kit' }));
  const kitHtml = await kit.text();
  assert.equal(kit.headers.get('x-robots-tag'), 'noindex');
  assert.equal(kitHtml.includes(HOW_GAP), true);
  assert.equal(/sparkloop|partner program|create a location|slide 1 of 3/i.test(kitHtml), false);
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

test('every stored how page links back to the index without changing the help url', async () => {
  for (const card of storedHowCards()) {
    const slug = howSlug(card.product, card.procedure);
    const res = await howPage(context(`/how/${slug}`, { path: slug }));
    const html = await res.text();
    assert.equal(res.status, 200, slug);
    assert.equal(html.includes('href="/how"'), true, slug);
    assert.equal(helpUrl(html), card.sources[0]?.url, slug);
    assert.equal(html.includes(`read ${new Date(`${card.read}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}`), true);
    assert.equal(steps(html).join('\n'), card.sources.flatMap((source) => source.groups.flatMap((group) => group.steps)).join('\n'));
  }
  assert.equal(storedHowCards().length, 72);
});

test('a how-page help click is counted apart from crawlers and bench traffic', async () => {
  assert.equal(EVENT_NAMES.includes('how_source_outbound'), false);
  const db = new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE events (id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, props_json TEXT, created_at TEXT NOT NULL, subject_key TEXT);`);
  const env = { DB: { prepare(sql: string) { return d1Prepare(db, sql); } } } as unknown as Env;
  const human = new Request('https://zo.fyi/api/how-source', { method: 'POST', headers: { referer: 'https://zo.fyi/how/klaviyo-cancel', 'user-agent': 'Mozilla/5.0' } });
  const crawler = new Request('https://zo.fyi/api/how-source', { method: 'POST', headers: { referer: 'https://zo.fyi/how/klaviyo-cancel', 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' } });
  const bench = new Request('https://zo.fyi/api/how-source', { method: 'POST', headers: { referer: 'https://zo.fyi/how/klaviyo-cancel', 'user-agent': 'Mozilla/5.0', 'x-zo-bench': '1' } });
  const elsewhere = new Request('https://zo.fyi/api/how-source', { method: 'POST', headers: { referer: 'https://zo.fyi/cancel/klaviyo', 'user-agent': 'Mozilla/5.0' } });
  assert.equal((await howSource({ request: human, env } as Parameters<typeof howSource>[0])).status, 204);
  await noteHowSource(env, crawler);
  await noteHowSource(env, bench);
  await noteHowSource(env, elsewhere);
  const rows = db.prepare('SELECT props_json FROM events').all() as { props_json: string }[];
  assert.deepEqual(rows.map((row) => JSON.parse(row.props_json)), [{ kind: 'human' }, { kind: 'crawler' }]);
});
