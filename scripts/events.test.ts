import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { EVENT_MAX_BYTES, EVENT_NAMES, noteReturnLookup, noteReturnNav, recordEvent } from '../server/auth/events.ts';
import { usageCounts } from '../server/auth/retention.ts';
import type { Env } from '../server/util.ts';
import { d1Prepare } from './d1mem.ts';

function mem() {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE events (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      props_json TEXT,
      created_at TEXT NOT NULL,
      subject_key TEXT
    );
  `);
  const d1 = {
    prepare(sql: string) {
      return d1Prepare(db, sql);
    },
  };
  return { db, env: { DB: d1 } as unknown as Env };
}

function post(body: string, headers: Record<string, string> = {}): Request {
  return new Request('http://127.0.0.1/api/events', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body,
  });
}

test('new allowlist names are stored and unknown names are dropped', async () => {
  const { db, env } = mem();
  for (const name of ['try_free_clicked', 'save_click', 'signin_error', 'sync_toggle'] as const) {
    const res = await recordEvent(post(JSON.stringify({ name, props: { surface: 'menu' } })), env);
    assert.equal(res.status, 204);
  }
  assert.equal(EVENT_NAMES.includes('value_prompt_shown'), true);
  assert.equal(EVENT_NAMES.includes('affiliate_clicked'), true);
  const unknown = await recordEvent(post(JSON.stringify({ name: 'email_optin', props: { on: true } })), env);
  assert.equal(unknown.status, 204);
  const names = db.prepare('SELECT name FROM events ORDER BY name').all() as { name: string }[];
  assert.deepEqual(names.map((row) => row.name), ['save_click', 'signin_error', 'sync_toggle', 'try_free_clicked']);
});

test('share, save, and watch counts drop the question', async () => {
  const { db, env } = mem();
  const res = await recordEvent(post(JSON.stringify({
    name: 'share_click',
    props: { path: '/a/slack-pro-price', query: 'Slack Pro price', sid: 'device' },
  })), env);
  assert.equal(res.status, 204);
  const row = db.prepare('SELECT name, props_json FROM events').get() as { name: string; props_json: string };
  assert.equal(row.name, 'share_click');
  assert.equal(row.props_json.includes('Slack'), false);
  assert.equal(row.props_json.includes('slack-pro'), false);
  assert.equal(row.props_json.includes('device'), true);
  assert.deepEqual(usageCounts([{ name: 'share_click', n: '2' }, { name: 'save_click', n: 4 }, { name: 'watch_price', n: 1 }]), { share: 2, save: 4, watch: 1, vendor: 0 });
});

test('a return after a cited number stores the day and not the question', async () => {
  const { db, env } = mem();
  const res = await recordEvent(post(JSON.stringify({
    name: 'return_visit',
    props: { day: 1, cited: 1, query: 'What is the Citi Double Cash annual fee?', question: 'Citi Double Cash', path: '/?q=citi' },
  })), env);
  assert.equal(res.status, 204);
  const row = db.prepare('SELECT props_json FROM events').get() as { props_json: string };
  const props = JSON.parse(row.props_json) as { day?: number; cited?: number; query?: string };
  assert.equal(props.day, 1);
  assert.equal(props.cited, 1);
  assert.equal(props.query, undefined);
  assert.equal(row.props_json.includes('Citi'), false);
  assert.equal(row.props_json.includes('citi'), false);
});

test('a vendor click stores the slug, the host, and a device hash', async () => {
  const { db, env } = mem();
  const res = await recordEvent(post(JSON.stringify({
    name: 'vendor_click',
    props: { slug: 'slack-pro', vendor: 'slack.com', where: 'price', query: 'Slack Pro price', path: '/?q=slack' },
  }), { cookie: 'zo_dev=abcdefghij' }), env);
  assert.equal(res.status, 204);
  const row = db.prepare('SELECT props_json, subject_key FROM events').get() as { props_json: string; subject_key: string };
  const props = JSON.parse(row.props_json) as { slug?: string; vendor?: string; where?: string; query?: string };
  assert.equal(props.slug, 'slack-pro');
  assert.equal(props.vendor, 'slack.com');
  assert.equal(props.where, 'price');
  assert.equal(props.query, undefined);
  assert.equal(row.props_json.includes('Slack'), false);
  assert.match(row.subject_key, /^[0-9a-f]{16}$/);
});

test('a deals click stores the retailer host and a human or crawler kind', async () => {
  const { db, env } = mem();
  const human = await recordEvent(post(JSON.stringify({
    name: 'deals_outbound',
    props: { host: 'www.nintendo.com', query: 'Switch bundle price' },
  })), env);
  assert.equal(human.status, 204);
  const bot = await recordEvent(post(JSON.stringify({
    name: 'deals_outbound',
    props: { host: 'leesa.com' },
  }), { 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' }), env);
  assert.equal(bot.status, 204);
  const rows = db.prepare('SELECT props_json FROM events').all() as { props_json: string }[];
  const props = rows.map((row) => JSON.parse(row.props_json) as { host?: string; kind?: string; query?: string });
  assert.deepEqual(props[0], { host: 'nintendo.com', kind: 'human' });
  assert.equal(props[0]?.query, undefined);
  assert.deepEqual(props[1], { host: 'leesa.com', kind: 'crawler' });
  const stray = await recordEvent(post(JSON.stringify({ name: 'deals_outbound', props: { host: 'example.com' } })), env);
  assert.equal(stray.status, 204);
  assert.equal((db.prepare('SELECT COUNT(*) AS n FROM events WHERE props_json IS NULL').get() as { n: number }).n, 1);
});

test('a return lookup stores the retailer and a human or crawler kind', async () => {
  const { db, env } = mem();
  await noteReturnLookup(env, new Request('https://zo.fyi/returns?retailer=Walmart&date=2026-10-01'), 'Walmart');
  await noteReturnLookup(env, new Request('https://zo.fyi/returns', { headers: { 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' } }), 'Target');
  await noteReturnLookup(env, new Request('https://zo.fyi/returns', { headers: { 'x-zo-bench': '1', 'user-agent': 'Mozilla/5.0' } }), 'Amazon');
  await noteReturnLookup(env, new Request('https://zo.fyi/returns', { headers: { 'user-agent': 'zo-bench' } }), 'Best Buy');
  const rows = db.prepare('SELECT props_json FROM events').all() as { props_json: string }[];
  assert.equal(rows.length, 2);
  const props = rows.map((row) => JSON.parse(row.props_json) as { retailer?: string; kind?: string; date?: string });
  assert.deepEqual(props[0], { retailer: 'walmart', kind: 'human' });
  assert.equal(props[0]?.date, undefined);
  assert.deepEqual(props[1], { retailer: 'target', kind: 'crawler' });
});

test('a return nav stores where the click came from and a human or crawler kind', async () => {
  const { db, env } = mem();
  const home = new Request('https://zo.fyi/returns', { headers: { referer: 'https://zo.fyi/' } });
  const bot = new Request('https://zo.fyi/returns', {
    headers: {
      referer: 'https://zo.fyi/a/i-bought-a-frame-at-macy-s-on-january-1-2027-wha-3141ebec',
      'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    },
  });
  const deals = new Request('https://zo.fyi/returns', { headers: { referer: 'https://zo.fyi/deals', 'user-agent': 'Mozilla/5.0' } });
  const bench = new Request('https://zo.fyi/returns', { headers: { referer: 'https://zo.fyi/', 'user-agent': 'zo-bench' } });
  const other = new Request('https://zo.fyi/returns', { headers: { referer: 'https://example.com/' } });
  await noteReturnNav(env, home);
  await noteReturnNav(env, bot);
  await noteReturnNav(env, deals);
  await noteReturnNav(env, bench);
  await noteReturnNav(env, other);
  const posted = await recordEvent(post(JSON.stringify({ name: 'returns_nav', props: { where: 'home' } })), env);
  assert.equal(posted.status, 204);
  const rows = db.prepare('SELECT name, props_json FROM events').all() as { name: string; props_json: string }[];
  assert.equal(rows.length, 3);
  assert.equal(rows.every((row) => row.name === 'returns_nav'), true);
  const props = rows.map((row) => JSON.parse(row.props_json) as { where?: string; kind?: string });
  assert.deepEqual(props[0], { where: 'home', kind: 'human' });
  assert.deepEqual(props[1], { where: 'answer', kind: 'crawler' });
  assert.deepEqual(props[2], { where: 'deals', kind: 'human' });
  assert.equal(JSON.stringify(props).includes('macy'), false);
});

test('a body over 1024 bytes is dropped and pii stays out', async () => {
  const { db, env } = mem();
  const big = JSON.stringify({ name: 'search_submitted', props: { q: 'x'.repeat(EVENT_MAX_BYTES) } });
  assert.equal(new TextEncoder().encode(big).length > EVENT_MAX_BYTES, true);
  const dropped = await recordEvent(post(big), env);
  assert.equal(dropped.status, 204);
  assert.equal((db.prepare('SELECT COUNT(*) AS n FROM events').get() as { n: number }).n, 0);

  const fit = JSON.stringify({ name: 'source_opened', props: { email: 'a@b.c', host: 'example.com' } });
  assert.equal(new TextEncoder().encode(fit).length <= EVENT_MAX_BYTES, true);
  const kept = await recordEvent(post(fit), env);
  assert.equal(kept.status, 204);
  const row = db.prepare('SELECT props_json FROM events').get() as { props_json: string };
  assert.equal(row.props_json.includes('a@b.c'), false);
  assert.equal(row.props_json.includes('example.com'), true);

  const bad = await recordEvent(post('{'), env);
  assert.equal(bad.status, 400);
  assert.equal((db.prepare('SELECT COUNT(*) AS n FROM events').get() as { n: number }).n, 1);
});
