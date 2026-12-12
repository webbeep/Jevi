import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { onRequestGet as changesGet, onRequestHead as changesHead } from '../functions/changes/[[path]].ts';
import { onRequestGet as dataGet, onRequestHead as dataHead } from '../functions/data/[[path]].ts';
import { onRequestGet as dealsGet, onRequestHead as dealsHead } from '../functions/deals.rss.ts';
import { onRequestGet as icsGet, onRequestHead as icsHead } from '../functions/returns.ics.ts';

async function types(get: (context: { request: Request; params: { path?: string }; env: Record<string, never> }) => Promise<Response>, head: (context: { request: Request; params: { path?: string }; env: Record<string, never> }) => Promise<Response>, url: string, path: string) {
  const context = { request: new Request(url), params: { path }, env: {} };
  const got = await get(context);
  const headed = await head({ request: new Request(url, { method: 'HEAD' }), params: { path }, env: {} });
  const body = await got.text();
  assert.equal(headed.headers.get('content-type'), got.headers.get('content-type'), url);
  assert.equal(await headed.text(), '');
  return body;
}

test('HEAD uses the GET content type for the calendar, feeds, and price file', async () => {
  const ics = await types(icsGet, icsHead, 'https://zo.fyi/returns.ics', '');
  assert.equal(ics.startsWith('BEGIN:VCALENDAR'), true);
  const rss = await types(dealsGet, dealsHead, 'https://zo.fyi/deals.rss', '');
  assert.equal(rss.includes('<rss'), true);
  const feed = await types(changesGet, changesHead, 'https://zo.fyi/changes/feed.xml', 'feed.xml');
  assert.equal(feed.includes('<rss'), true);
  const prices = await types(dataGet, dataHead, 'https://zo.fyi/data/prices.json', 'prices.json');
  assert.equal(prices.startsWith('{') || prices.startsWith('['), true);
});

test('the not-found page is not the homepage', () => {
  const html = readFileSync('public/404.html', 'utf8');
  assert.equal(html.includes('rel="canonical"'), false);
  assert.equal(html.includes('id="root"'), false);
  assert.equal(html.includes('https://zo.fyi/'), false);
  assert.match(html, /That page is not on zo/);
});
