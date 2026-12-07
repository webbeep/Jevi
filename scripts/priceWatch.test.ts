import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import type { AnswerCard, CardNode } from '../shared/card.ts';
import { sameWatchPrice, watchTarget } from '../shared/priceWatch.ts';
import { signDevice } from '../server/auth/device.ts';
import { checkDueQuotes, createWatch, deleteWatch, notePrice, watchStatus } from '../server/priceWatch.ts';
import { b64urlToBytes, type PushSubscription } from '../server/webPush.ts';
import type { Env } from '../server/util.ts';
import { d1Prepare } from './d1mem.ts';

const SECRET = 'test-session-secret-32chars!!';
const DEVICE = 'ab'.repeat(16);

function mem() {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE usage (day TEXT NOT NULL, subject_key TEXT NOT NULL, count INTEGER NOT NULL, PRIMARY KEY (day, subject_key));
    CREATE TABLE price_watches (
      id TEXT PRIMARY KEY NOT NULL,
      device_key TEXT NOT NULL,
      subject_key TEXT NOT NULL,
      label TEXT NOT NULL,
      query TEXT NOT NULL,
      origin TEXT NOT NULL,
      price REAL NOT NULL,
      currency TEXT NOT NULL,
      quote TEXT,
      channel TEXT NOT NULL,
      email TEXT,
      push_json TEXT,
      created_at TEXT NOT NULL,
      alerted_at TEXT,
      checked_at TEXT,
      UNIQUE (device_key, subject_key)
    );
    CREATE TABLE app_secret (name TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
  `);
  const d1 = { prepare(sql: string) { return d1Prepare(db, sql); } };
  const env = { DB: d1, SESSION_SECRET: SECRET } as unknown as Env;
  return { db, env };
}

async function cookie(): Promise<string> {
  return `zo_dev=${encodeURIComponent(await signDevice(DEVICE, SECRET))}`;
}

function post(body: unknown, extra: Record<string, string> = {}): Promise<Request> {
  return cookie().then((value) => new Request('https://preview.example/api/watch', {
    method: 'POST',
    headers: { cookie: value, 'content-type': 'application/json', ...extra },
    body: JSON.stringify(body),
  }));
}

const ticker = (price: number): CardNode => ({
  type: 'ticker',
  symbol: 'ZZZZ',
  name: 'Northwind',
  kind: 'stock',
  currency: 'USD',
  feed: 'Feed',
  series: { range: '1D', points: [[1, price - 1], [2, price]], base: price - 1, price, at: '2026-12-05T00:00:00Z' },
});

function card(title: string, body: CardNode[]): Pick<AnswerCard, 'title' | 'body'> {
  return { title, body };
}

test('a cited price is watchable and an uncited number is not', () => {
  const lamp = watchTarget(card('Northwind lamp', [
    { type: 'tile', label: 'Northwind lamp', value: '$40 [2]', source: 2 },
  ]));
  assert.equal(lamp?.key, 'p:northwind lamp:USD');
  assert.equal(lamp?.price, 40);
  assert.equal(lamp?.quote, undefined);

  assert.equal(watchTarget(card('Northwind lamp', [
    { type: 'tile', label: 'Northwind lamp', value: '$40' },
  ])), undefined);

  assert.equal(watchTarget(card('A mountain', [
    { type: 'stat', label: 'Elevation', value: '29,032 ft [1]' },
  ])), undefined);

  const citedApart = watchTarget(card('Annual fee', [
    { type: 'hero', value: '$325', label: 'Annual fee' },
    { type: 'citations', refs: [1] },
  ]));
  assert.equal(citedApart?.price, 325);
  assert.equal(citedApart?.currency, 'USD');
  assert.equal(citedApart?.label, 'Annual fee');

  const free = watchTarget(card('Northwind', [
    { type: 'hero', value: '$0', label: 'Northwind', caption: 'per month [1]' },
  ]));
  assert.equal(free?.price, 0);
  assert.equal(free?.currency, 'USD');

  const euro = watchTarget(card('Ferry', [
    { type: 'text', text: 'The fare is €12 [3].' },
  ]));
  assert.equal(euro?.currency, 'EUR');
  assert.equal(euro?.price, 12);
  assert.equal(euro?.label, 'Ferry');
});

test('the label is the thing the price is of, and only the first cited price', () => {
  const named = watchTarget(card('Desk prices', [
    { type: 'tile', label: 'Price', value: '$40 [1]', source: 1 },
  ]));
  assert.equal(named?.label, 'Desk prices');
  assert.equal(named?.key, 'p:desk prices:USD');

  const first = watchTarget(card('Two lamps', [
    { type: 'tile', label: 'Northwind', value: '$40 [1]', source: 1 },
    { type: 'tile', label: 'Southwind', value: '$55 [2]', source: 2 },
  ]));
  assert.equal(first?.label, 'Northwind');
  assert.equal(first?.price, 40);
});

test('a stock card watches the quote, not another cited amount', () => {
  const hit = watchTarget(card('Northwind', [
    { type: 'tile', label: 'Range', value: '$200 [1]', source: 1 },
    ticker(10),
  ]));
  assert.equal(hit?.key, 'q:ZZZZ');
  assert.equal(hit?.quote, 'ZZZZ');
  assert.equal(hit?.price, 10);
  assert.equal(hit?.label, 'Northwind');
});

test('a sourced plan price is watchable and an unsourced one is not', () => {
  const sourced = watchTarget(card('Plans', [{
    type: 'pricing',
    seats: 1,
    billing: 'monthly',
    plans: [{
      name: 'Northwind',
      prices: [{ amount: 12, currency: 'USD', unit: 'flat', period: 'month', billing: 'monthly', sourceUrl: 'https://example.com/price' }],
    }],
  }]));
  assert.equal(sourced?.key, 'p:northwind:USD');
  assert.equal(sourced?.price, 12);

  assert.equal(watchTarget(card('Plans', [{
    type: 'pricing',
    seats: 1,
    billing: 'monthly',
    plans: [{
      name: 'Northwind',
      prices: [{ amount: 12, currency: 'USD', unit: 'flat', period: 'month', billing: 'monthly' }],
    }],
  }])), undefined);
});

test('a signed-out watch on a split card stays on the regular amount', () => {
  const hit = watchTarget(card('ElevenLabs Starter', [
    { type: 'hero', value: '$1', label: 'Starter', caption: 'ElevenLabs Starter costs $6/month billed monthly, the first month is $1' },
    { type: 'text', text: 'ElevenLabs Starter costs $6/month billed monthly, the first month is $1, checked Dec 7, 2026 [1]' },
  ]));
  assert.equal(hit?.price, 6);
  assert.equal(hit?.label, 'ElevenLabs Starter');
  assert.equal(hit?.currency, 'USD');
});

test('email is refused when no mailer is bound', async () => {
  const { env } = mem();
  const res = await createWatch(await post({
    label: 'Northwind lamp',
    price: 40,
    currency: 'USD',
    query: 'northwind lamp price',
    channel: 'email',
    email: 'person@example.com',
  }), env);
  assert.equal(res.status, 400);
});

test('a signed-out watch stores the vendor page and not the question', async () => {
  const { db, env } = mem();
  const res = await createWatch(await post({
    label: 'Pro',
    price: 7.99,
    currency: 'USD',
    query: 'What is the Pro price?',
    channel: 'local',
    vendor: 'https://vendor.example/pricing',
  }), env);
  assert.equal(res.status, 200);
  const row = db.prepare(`SELECT query, origin, channel FROM price_watches`).get() as { query: string; origin: string; channel: string };
  assert.equal(row.query, '');
  assert.equal(row.origin, 'https://vendor.example/pricing');
  assert.equal(row.channel, 'local');
  const reading = db.prepare(`SELECT vendor_url, plan, latest_price FROM price_readings`).get() as { vendor_url: string; plan: string; latest_price: number | null };
  assert.equal(reading.vendor_url, 'https://vendor.example/pricing');
  assert.equal(reading.plan, 'Pro');
  assert.equal(reading.latest_price, null);
  const status = await watchStatus(new Request('https://preview.example/api/watch?key=p:pro:USD', {
    headers: { cookie: await cookie() },
  }), env);
  const body = await status.json() as { watching: boolean; vendor?: string; latest?: unknown };
  assert.equal(body.watching, true);
  assert.equal(body.vendor, 'https://vendor.example/pricing');
  assert.equal(body.latest, null);
});

test('creating a watch does not count against the daily ask cap', async () => {
  const { db, env } = mem();
  (env as { EMAIL?: { send: () => Promise<void> } }).EMAIL = { send: async () => undefined };
  db.prepare(`INSERT INTO usage (day, subject_key, count) VALUES ('2026-12-05', ?1, 5)`).run(`d:${DEVICE}`);
  const res = await createWatch(await post({
    label: 'Northwind lamp',
    price: 40,
    currency: 'USD',
    query: 'northwind lamp price',
    channel: 'email',
    email: 'person@example.com',
  }), env);
  assert.equal(res.status, 200);
  const body = await res.json() as { key: string; watching: boolean };
  assert.equal(body.watching, true);
  assert.equal(body.key, 'p:northwind lamp:USD');
  const usage = db.prepare(`SELECT count FROM usage WHERE subject_key = ?1`).get(`d:${DEVICE}`) as { count: number };
  assert.equal(usage.count, 5);
  const row = db.prepare(`SELECT email, origin, channel FROM price_watches`).get() as { email: string; origin: string; channel: string };
  assert.equal(row.email, 'person@example.com');
  assert.equal(row.origin, 'https://preview.example');
  assert.equal(row.channel, 'email');
});

test('a price change sends one note, and the same price does not', async () => {
  const { db, env } = mem();
  const sent: { to: string; subject: string; text: string }[] = [];
  (env as { EMAIL?: { send: (message: { to: string; subject: string; text: string }) => Promise<void> } }).EMAIL = {
    send: async (message) => { sent.push(message); },
  };
  const res = await createWatch(await post({
    label: 'Northwind lamp',
    price: 40,
    currency: 'USD',
    query: 'northwind lamp price',
    channel: 'email',
    email: 'person@example.com',
  }), env);
  assert.equal(res.status, 200);

  const started = Date.parse('2026-12-05T12:00:00Z');
  await notePrice(env, 'p:northwind lamp:USD', 40, started);
  assert.equal(sent.length, 0);

  await notePrice(env, 'p:northwind lamp:USD', 36, started);
  assert.equal(sent.length, 1);
  assert.equal(sent[0]?.to, 'person@example.com');
  assert.equal(sent[0]?.subject, 'Northwind lamp is $36');
  assert.match(sent[0]?.text ?? '', /It was \$40\./);
  assert.match(sent[0]?.text ?? '', /https:\/\/preview\.example\/\?q=northwind\+lamp\+price/);
  assert.equal((sent[0]?.text ?? '').includes('Yahoo'), false);

  await notePrice(env, 'p:northwind lamp:USD', 30, started + 60 * 60 * 1000);
  assert.equal(sent.length, 1);

  await notePrice(env, 'p:northwind lamp:USD', 28, started + 21 * 60 * 60 * 1000);
  assert.equal(sent.length, 2);
  const usage = db.prepare(`SELECT count FROM usage`).get() as { count: number } | undefined;
  assert.equal(usage, undefined);
});

test('stopping a watch removes it and does not count an ask', async () => {
  const { db, env } = mem();
  (env as { EMAIL?: { send: () => Promise<void> } }).EMAIL = { send: async () => undefined };
  const body = { label: 'Northwind lamp', price: 40, currency: 'USD', query: 'northwind lamp price', channel: 'email', email: 'a@b.c' };
  assert.equal((await createWatch(await post(body), env)).status, 200);
  const stop = await deleteWatch(new Request('https://preview.example/api/watch', {
    method: 'DELETE',
    headers: { cookie: await cookie(), 'content-type': 'application/json' },
    body: JSON.stringify(body),
  }), env);
  assert.equal(stop.status, 200);
  assert.equal((db.prepare(`SELECT COUNT(*) AS n FROM price_watches`).get() as { n: number }).n, 0);
  assert.equal((db.prepare(`SELECT COUNT(*) AS n FROM usage`).get() as { n: number }).n, 0);
});

test('a browser notification round-trips and a dead subscription is dropped', async () => {
  const { db, env } = mem();
  const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const rawPub = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  const auth = crypto.getRandomValues(new Uint8Array(16));
  const sub: PushSubscription = {
    endpoint: 'https://push.example/v1/send',
    keys: { p256dh: b64(rawPub), auth: b64(auth) },
  };
  assert.equal((await createWatch(await post({
    label: 'Northwind',
    price: 10,
    currency: 'USD',
    quote: 'zzzz',
    query: 'ZZZZ',
    channel: 'push',
    push: sub,
  }), env)).status, 200);
  const row = db.prepare(`SELECT subject_key, quote FROM price_watches`).get() as { subject_key: string; quote: string };
  assert.equal(row.subject_key, 'q:ZZZZ');
  assert.equal(row.quote, 'ZZZZ');

  const calls: { body: Uint8Array; authz: string }[] = [];
  const original = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url === sub.endpoint) {
      const bytes = new Uint8Array(await new Response(init?.body).arrayBuffer());
      calls.push({ body: bytes, authz: new Headers(init?.headers).get('authorization') ?? '' });
      return new Response(null, { status: 201 });
    }
    return original(input, init);
  }) as typeof fetch;
  try {
    await notePrice(env, 'q:ZZZZ', 12, Date.parse('2026-12-05T12:00:00Z'));
  } finally {
    globalThis.fetch = original;
  }
  assert.equal(calls.length, 1);
  const opened = await openPush(pair.privateKey, rawPub, auth, calls[0]!.body);
  assert.equal(JSON.parse(opened).title, 'Northwind is $12');
  assert.match(calls[0]!.authz, /^vapid t=/);
  const pub = calls[0]!.authz.split('k=')[1] ?? '';
  assert.equal(b64urlToBytes(pub).length, 65);

  globalThis.fetch = (async () => new Response(null, { status: 410 })) as typeof fetch;
  try {
    await notePrice(env, 'q:ZZZZ', 14, Date.parse('2026-12-06T12:00:00Z'));
  } finally {
    globalThis.fetch = original;
  }
  assert.equal((db.prepare(`SELECT COUNT(*) AS n FROM price_watches`).get() as { n: number }).n, 0);
});

test('a quote check does not count an ask when the feed is down', async () => {
  const { db, env } = mem();
  (env as { EMAIL?: { send: () => Promise<void> } }).EMAIL = { send: async () => undefined };
  assert.equal((await createWatch(await post({
    label: 'Northwind', price: 10, currency: 'USD', quote: 'ZZZZ', query: 'ZZZZ', channel: 'email', email: 'a@b.c',
  }), env)).status, 200);
  const original = globalThis.fetch;
  globalThis.fetch = (async () => { throw new Error('offline'); }) as typeof fetch;
  try {
    assert.equal(await checkDueQuotes(env, Date.parse('2026-12-05T12:00:00Z')), 0);
  } finally {
    globalThis.fetch = original;
  }
  assert.equal((db.prepare(`SELECT COUNT(*) AS n FROM usage`).get() as { n: number }).n, 0);
  assert.equal((db.prepare(`SELECT COUNT(*) AS n FROM price_watches`).get() as { n: number }).n, 1);
});

test('sameWatchPrice ignores a difference the card would not show', () => {
  assert.equal(sameWatchPrice(40, 40.001), true);
  assert.equal(sameWatchPrice(40, 40.02), false);
  assert.equal(sameWatchPrice(0.00001234, 0.00001234), true);
  assert.equal(sameWatchPrice(0.00001234, 0.00001235), false);
});

async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, bits: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, bits));
}

async function openPush(privateKey: CryptoKey, uaPublic: Uint8Array, auth: Uint8Array, body: Uint8Array): Promise<string> {
  const salt = body.slice(0, 16);
  const idlen = body[20] ?? 0;
  const asPublic = body.slice(21, 21 + idlen);
  const cipher = body.slice(21 + idlen);
  const asKey = await crypto.subtle.importKey('raw', asPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const secret = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: asKey }, privateKey, 256));
  const enc = new TextEncoder();
  const ikm = await hkdf(auth, secret, concat([enc.encode('WebPush: info\0'), uaPublic, asPublic]), 256);
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 128);
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 96);
  const aes = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt']);
  const padded = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce }, aes, cipher));
  let end = padded.length;
  while (end > 0 && padded[end - 1] === 0) end -= 1;
  if (padded[end - 1] !== 2) throw new Error('bad padding');
  return new TextDecoder().decode(padded.slice(0, end - 1));
}

function b64(bytes: Uint8Array): string {
  let text = '';
  for (const byte of bytes) text += String.fromCharCode(byte);
  return btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function concat(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, part) => n + part.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}
