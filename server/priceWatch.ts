/**
 * Save a price watch and tell the person when that price changes.
 * Creating a watch does not touch the daily ask counter.
 */

import type { CardNode } from '../shared/card';
import { sameWatchPrice, subjectKey, watchNotice, watchTarget, WATCH_AGAIN_MS, type WatchTarget } from '../shared/priceWatch';
import { TICKER_SYMBOL } from '../shared/ticker';
import { randomId } from './auth/crypto';
import { readCookie, verifyDevice } from './auth/device';
import { d1, sessionSecret } from './auth/env';
import { fetchSeries } from './liveQuote';
import type { Env } from './util';
import { json } from './util';
import { readingFor, rememberReading, rereadIfDue } from './watchRead';
import { generateVapid, importVapid, sendWebPush, type PushResult, type PushSubscription, type Vapid } from './webPush';

const MAX_WATCHES = 30;
const CHECK_GAP_MS = 15 * 60 * 1000;
const QUOTES_PER_PASS = 4;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type WatchRow = {
  id: string;
  label: string;
  query: string;
  origin: string;
  price: number;
  currency: string;
  channel: string;
  email: string | null;
  push_json: string | null;
  alerted_at: string | null;
};

type EmailBinding = { send: (message: { to: string; from: { email: string; name: string }; subject: string; text: string }) => Promise<unknown> };

function mailer(env: Env): EmailBinding | undefined {
  const binding = (env as { EMAIL?: EmailBinding }).EMAIL;
  return binding && typeof binding.send === 'function' ? binding : undefined;
}

async function deviceKey(request: Request, env: Env): Promise<string | null> {
  const secret = sessionSecret(env);
  if (!secret) return null;
  const raw = readCookie(request.headers.get('cookie'), 'zo_dev');
  if (!raw) return null;
  const id = await verifyDevice(raw, secret);
  return id ? `d:${id}` : null;
}

async function vapid(env: Env): Promise<Vapid | undefined> {
  const db = d1(env);
  if (!db) return undefined;
  const row = await db.prepare(`SELECT value FROM app_secret WHERE name = ?1`).bind('vapid').first<{ value: string }>();
  if (row?.value) {
    try {
      return await importVapid(JSON.parse(row.value) as { jwk: JsonWebKey; publicKey: string });
    } catch {
      return undefined;
    }
  }
  const created = await generateVapid();
  await db.prepare(
    `INSERT INTO app_secret (name, value) VALUES (?1, ?2) ON CONFLICT(name) DO NOTHING`,
  ).bind('vapid', JSON.stringify({ jwk: created.jwk, publicKey: created.publicKey })).run();
  const stored = await db.prepare(`SELECT value FROM app_secret WHERE name = ?1`).bind('vapid').first<{ value: string }>();
  if (!stored?.value) return created;
  try {
    return await importVapid(JSON.parse(stored.value) as { jwk: JsonWebKey; publicKey: string });
  } catch {
    return created;
  }
}

export async function watchPublicKey(env: Env): Promise<string> {
  const key = await vapid(env);
  return key?.publicKey ?? '';
}

function targetFrom(body: {
  label?: unknown;
  price?: unknown;
  currency?: unknown;
  quote?: unknown;
}): WatchTarget | undefined {
  const label = typeof body.label === 'string' ? body.label.trim().slice(0, 80) : '';
  const price = typeof body.price === 'number' ? body.price : Number.NaN;
  const currency = typeof body.currency === 'string' ? body.currency.trim().toUpperCase() : '';
  const quote = typeof body.quote === 'string' ? body.quote.trim().toUpperCase() : '';
  if (!label || !Number.isFinite(price) || price < 0 || price > 1e12 || !/^[A-Z]{3}$/.test(currency)) return undefined;
  if (body.quote != null && body.quote !== '' && !TICKER_SYMBOL.test(quote)) return undefined;
  const key = subjectKey(label, currency, quote || undefined);
  if (!key) return undefined;
  const target: WatchTarget = { key, label, price, currency };
  if (quote && key.startsWith('q:')) target.quote = quote;
  return target;
}

function readPush(value: unknown): PushSubscription | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const row = value as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
  if (typeof row.endpoint !== 'string' || !/^https:\/\//i.test(row.endpoint) || row.endpoint.length > 2000) return undefined;
  const p256dh = row.keys?.p256dh;
  const auth = row.keys?.auth;
  if (typeof p256dh !== 'string' || typeof auth !== 'string' || p256dh.length > 200 || auth.length > 80) return undefined;
  return { endpoint: row.endpoint, keys: { p256dh, auth } };
}

async function readBody(request: Request): Promise<Record<string, unknown> | undefined> {
  const raw = await request.text();
  if (raw.length > 8000) return undefined;
  try {
    const body = JSON.parse(raw) as unknown;
    return body && typeof body === 'object' && !Array.isArray(body) ? body as Record<string, unknown> : undefined;
  } catch {
    return undefined;
  }
}

export async function watchStatus(request: Request, env: Env): Promise<Response> {
  const device = await deviceKey(request, env);
  const key = new URL(request.url).searchParams.get('key') ?? '';
  const publicKey = await watchPublicKey(env).catch(() => '');
  const email = Boolean(mailer(env));
  if (!device) return json({ watching: false, publicKey, email });
  const db = d1(env);
  if (!db || !key) return json({ watching: false, publicKey, email });
  try {
    const row = await db.prepare(
      `SELECT channel, origin, label FROM price_watches WHERE device_key = ?1 AND subject_key = ?2`,
    ).bind(device, key).first<{ channel: string; origin: string; label: string }>();
    if (!row) return json({ watching: false, publicKey, email });
    if (row.channel === 'local') {
      const latest = await readingFor(env, row.origin, row.label);
      return json({ watching: true, channel: row.channel, vendor: row.origin, latest, publicKey, email });
    }
    return json({ watching: true, channel: row.channel, publicKey, email });
  } catch {
    return json({ watching: false, publicKey, email });
  }
}

export async function createWatch(request: Request, env: Env): Promise<Response> {
  const device = await deviceKey(request, env);
  if (!device) return json({ error: "Couldn't watch." }, 401);
  const db = d1(env);
  if (!db) return json({ error: "Couldn't watch." }, 503);
  const body = await readBody(request);
  if (!body) return json({ error: "Couldn't watch." }, 400);
  const target = targetFrom(body);
  const local = body.channel === 'local';
  const channel = local ? 'local' : body.channel === 'email' || body.channel === 'push' ? body.channel : undefined;
  if (!target || !channel) return json({ error: "Couldn't watch." }, 400);
  const vendor = local ? vendorPage(body.vendor) : undefined;
  if (local && !vendor) return json({ error: "Couldn't watch." }, 400);
  if (local && vendor && body.refresh === true) {
    const latest = await rereadIfDue(env, vendor, target.label).catch(() => null);
    return json({ watching: true, channel: 'local', latest });
  }
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const push = readPush(body.push);
  if (!local && channel === 'email' && !mailer(env)) return json({ error: "Couldn't watch." }, 400);
  if (!local && channel === 'email' && !EMAIL.test(email)) return json({ error: "Couldn't watch." }, 400);
  if (!local && channel === 'push' && !push) return json({ error: "Couldn't watch." }, 400);
  const query = local ? '' : typeof body.query === 'string' ? body.query.trim().slice(0, 300) : '';
  const origin = vendor ?? new URL(request.url).origin;
  try {
    const have = await db.prepare(
      `SELECT COUNT(*) AS n FROM price_watches WHERE device_key = ?1`,
    ).bind(device).first<{ n: number }>();
    const mine = await db.prepare(
      `SELECT id FROM price_watches WHERE device_key = ?1 AND subject_key = ?2`,
    ).bind(device, target.key).first<{ id: string }>();
    if (!mine && Number(have?.n ?? 0) >= MAX_WATCHES) return json({ error: 'Too many watches.' }, 400);
    const now = new Date().toISOString();
    await db.prepare(
      `INSERT INTO price_watches (id, device_key, subject_key, label, query, origin, price, currency, quote, channel, email, push_json, created_at, alerted_at, checked_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, NULL, NULL)
       ON CONFLICT(device_key, subject_key) DO UPDATE SET
         label = excluded.label, query = excluded.query, origin = excluded.origin, price = excluded.price,
         currency = excluded.currency, quote = excluded.quote, channel = excluded.channel,
         email = excluded.email, push_json = excluded.push_json, alerted_at = NULL`,
    ).bind(
      randomId(),
      device,
      target.key,
      target.label,
      query,
      origin,
      target.price,
      target.currency,
      target.quote ?? null,
      channel,
      channel === 'email' ? email : null,
      channel === 'push' ? JSON.stringify(push) : null,
      now,
    ).run();
    if (local && vendor) await rememberReading(env, vendor, target.label);
    return json({ watching: true, channel, key: target.key });
  } catch (err) {
    console.error('watch', err instanceof Error ? err.name : 'error');
    return json({ error: "Couldn't watch." }, 503);
  }
}

export async function deleteWatch(request: Request, env: Env): Promise<Response> {
  const device = await deviceKey(request, env);
  if (!device) return json({ watching: false });
  const db = d1(env);
  const body = await readBody(request);
  const target = body ? targetFrom(body) : undefined;
  if (!db || !target) return json({ error: "Couldn't watch." }, 400);
  try {
    await db.prepare(`DELETE FROM price_watches WHERE device_key = ?1 AND subject_key = ?2`).bind(device, target.key).run();
    return json({ watching: false, key: target.key });
  } catch {
    return json({ error: "Couldn't watch." }, 503);
  }
}

function vendorPage(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return undefined;
    if (url.username || url.password) return undefined;
    return url.toString();
  } catch {
    return undefined;
  }
}

function returnUrl(origin: string, query: string): string {
  try {
    const base = new URL(origin);
    if (base.protocol !== 'https:' && base.protocol !== 'http:') return origin;
    if (!query) return base.origin + '/';
    return `${base.origin}/?${new URLSearchParams({ q: query })}`;
  } catch {
    return origin;
  }
}

async function deliver(env: Env, row: WatchRow, price: number): Promise<PushResult> {
  const note = watchNotice(row.label, price, row.price, row.currency);
  const url = returnUrl(row.origin, row.query);
  if (row.channel === 'email') {
    const send = mailer(env);
    if (!send || !row.email) return 'retry';
    try {
      await send.send({
        to: row.email,
        from: { email: env.ZO_ALERT_FROM || 'ask@zo.fyi', name: 'ZO' },
        subject: note.title,
        text: `${note.title}\n${note.body}\n\n${url}\n`,
      });
      return 'sent';
    } catch {
      return 'retry';
    }
  }
  if (row.channel === 'push') {
    if (!row.push_json) return 'drop';
    let sub: PushSubscription;
    try {
      sub = JSON.parse(row.push_json) as PushSubscription;
    } catch {
      return 'drop';
    }
    if (!sub?.endpoint || !sub.keys?.p256dh || !sub.keys?.auth) return 'drop';
    const key = await vapid(env);
    if (!key) return 'retry';
    return sendWebPush(sub, JSON.stringify({ title: note.title, body: note.body, url }), key);
  }
  return 'drop';
}

/** Tell every watch on this subject when the price moved. */
export async function notePrice(env: Env, key: string, price: number, now = Date.now()): Promise<void> {
  const db = d1(env);
  if (!db || !Number.isFinite(price)) return;
  let rows: WatchRow[] = [];
  try {
    const found = await db.prepare(
      `SELECT id, label, query, origin, price, currency, channel, email, push_json, alerted_at FROM price_watches WHERE subject_key = ?1`,
    ).bind(key).all<WatchRow>();
    rows = found.results ?? [];
  } catch {
    return;
  }
  const gap = new Date(now - WATCH_AGAIN_MS).toISOString();
  for (const row of rows) {
    if (sameWatchPrice(Number(row.price), price)) continue;
    if (row.alerted_at && row.alerted_at > gap) continue;
    const at = new Date(now).toISOString();
    try {
      const updated = await db.prepare(
        `UPDATE price_watches SET price = ?1, alerted_at = ?2 WHERE id = ?3 AND alerted_at IS ?4`,
      ).bind(price, at, row.id, row.alerted_at).run();
      if (!updated.meta.changes) continue;
      const result = await deliver(env, row, price);
      if (result === 'sent') continue;
      if (result === 'drop') {
        await db.prepare(`DELETE FROM price_watches WHERE id = ?1`).bind(row.id).run();
        continue;
      }
      await db.prepare(
        `UPDATE price_watches SET price = ?1, alerted_at = ?2 WHERE id = ?3 AND alerted_at = ?4`,
      ).bind(row.price, row.alerted_at, row.id, at).run();
    } catch (err) {
      console.error('watch', err instanceof Error ? err.name : 'error');
    }
  }
}

/** A finished card stated a price. Watches on that price get checked. Does not change the card. */
export async function noteSeenCard(env: Env, card: { title: string; body: CardNode[] }): Promise<void> {
  const target = watchTarget(card);
  if (!target) return;
  await notePrice(env, target.key, target.price);
}

/** Re-read a few live quotes that have watches. Keyless feeds only. */
export async function checkDueQuotes(env: Env, now = Date.now()): Promise<number> {
  const db = d1(env);
  if (!db) return 0;
  const due = new Date(now - CHECK_GAP_MS).toISOString();
  let symbols: string[] = [];
  try {
    const found = await db.prepare(
      `SELECT quote FROM price_watches
       WHERE quote IS NOT NULL AND (checked_at IS NULL OR checked_at < ?1)
       GROUP BY quote LIMIT ?2`,
    ).bind(due, QUOTES_PER_PASS).all<{ quote: string }>();
    symbols = (found.results ?? []).map((row) => row.quote).filter((symbol) => TICKER_SYMBOL.test(symbol));
  } catch {
    return 0;
  }
  let checked = 0;
  for (const symbol of symbols) {
    const series = await fetchSeries(symbol, '1D').catch(() => undefined);
    const at = new Date(now).toISOString();
    if (!series) continue;
    await db.prepare(`UPDATE price_watches SET checked_at = ?1 WHERE quote = ?2`).bind(at, symbol.toUpperCase()).run().catch(() => undefined);
    await notePrice(env, `q:${symbol.toUpperCase()}`, series.series.price, now);
    checked += 1;
  }
  return checked;
}
