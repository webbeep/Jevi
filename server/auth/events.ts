import { isCrawler } from '../../shared/crawler.ts';
import type { Env } from '../util.ts';
import { json } from '../util.ts';
import { deviceHash, readCookie, verifyDevice } from './device.ts';
import { benchBypass, d1, sessionSecret } from './env.ts';
import { currentUser } from './session.ts';

export const EVENT_NAMES = [
  'landing_view',
  'first_ask',
  'gate_hit',
  'signin_start',
  'signin_ok',
  'value_prompt_click',
  'soft_prompt_dismiss',
  'onetap_shown',
  'onetap_ok',
  'try_free_clicked',
  'value_prompt_shown',
  'soft_prompt_shown',
  'search_submitted',
  'card_interacted',
  'followup_sent',
  'answer_done',
  'return_visit',
  'source_opened',
  'affiliate_clicked',
  'save_click',
  'unsave_click',
  'share_click',
  'watch_price',
  'vendor_click',
  'deals_outbound',
  'vs_open',
  'signout',
  'sync_toggle',
  'signin_error',
] as const;

/** Bodies larger than this are dropped with 204 and never written. */
export const EVENT_MAX_BYTES = 1024;

const drop = () => new Response(null, { status: 204 });

function byteLength(value: string): number {
  return new TextEncoder().encode(value).length;
}

const PII = /^(email|e-mail|ip|token|credential|password|secret|cookie|authorization|avatar|phone|google_sub|sub)$/i;
const USAGE = new Set(['share_click', 'save_click', 'watch_price', 'vendor_click']);
const RETENTION = new Set(['answer_done', 'return_visit', 'vs_open']);
const QUESTION = /^(query|question|q|ask|label|quote|title|path|card|answer)$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function cleanProps(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(cleanProps);
  if (!value || typeof value !== 'object') {
    if (typeof value === 'string' && EMAIL.test(value)) return undefined;
    return value;
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (PII.test(k)) continue;
    const next = cleanProps(v);
    if (next !== undefined) out[k] = next;
  }
  return out;
}

/** A vendor click keeps the slug and the vendor host. The question and the address stay out. */
function clickProps(value: Record<string, unknown> | null): string | null {
  const slug = typeof value?.slug === 'string' ? value.slug.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 80) : '';
  const vendor = typeof value?.vendor === 'string' ? value.vendor.toLowerCase().replace(/[^a-z0-9.-]/g, '').slice(0, 80) : '';
  const where = value?.where === 'price' || value?.where === 'card' || value?.where === 'cards' ? value.where : '';
  if (!slug && !vendor) return null;
  return JSON.stringify({ slug, vendor, where });
}

/** A deals page click keeps the retailer host and whether the caller is a crawler. The question stays out. */
function dealsClickProps(value: Record<string, unknown> | null, request: Request): string | null {
  const raw = typeof value?.host === 'string' ? value.host.toLowerCase().replace(/^www\./, '') : '';
  const host = raw === 'nintendo.com' || raw === 'leesa.com' ? raw : '';
  if (!host) return null;
  const kind = isCrawler(request.headers.get('user-agent')) ? 'crawler' : 'human';
  return JSON.stringify({ host, kind });
}

export async function recordEvent(request: Request, env: Env): Promise<Response> {
  // A bench request is not a person coming back. It does not enter the retention counts.
  if (benchBypass(request, env)) return drop();
  const declared = Number(request.headers.get('content-length') || '');
  if (Number.isFinite(declared) && declared > EVENT_MAX_BYTES) return drop();
  const raw = await request.text();
  if (byteLength(raw) > EVENT_MAX_BYTES) return drop();
  let body: { name?: unknown; props?: unknown };
  try {
    body = JSON.parse(raw) as { name?: unknown; props?: unknown };
  } catch {
    return json({ error: 'Invalid JSON body' }, 400);
  }
  if (!body || typeof body !== 'object') return drop();
  const name = typeof body.name === 'string' ? body.name : '';
  if (!EVENT_NAMES.includes(name as (typeof EVENT_NAMES)[number])) return drop();
  if (body.props !== undefined && (typeof body.props !== 'object' || body.props === null || Array.isArray(body.props))) {
    return json({ error: 'Invalid props' }, 400);
  }
  const db = d1(env);
  if (!db) return new Response(null, { status: 204 });
  const user = await currentUser(request, env);
  let subject: string | null = user && !user.anonymous ? `u:${user.id}` : null;
  if (!subject) {
    const secret = sessionSecret(env);
    const rawCookie = readCookie(request.headers.get('cookie'), 'zo_dev');
    const id = secret && rawCookie ? await verifyDevice(rawCookie, secret) : null;
    subject = id ? `d:${id}` : null;
  }
  const cleaned = body.props ? cleanProps(body.props) as Record<string, unknown> : null;
  let props = cleaned ? JSON.stringify(cleaned) : null;
  if (name === 'vendor_click') {
    subject = await deviceHash(request.headers.get('cookie')) ?? null;
    props = clickProps(cleaned);
  } else if (name === 'deals_outbound') {
    subject = await deviceHash(request.headers.get('cookie')) ?? null;
    props = dealsClickProps(cleaned, request);
  } else if (cleaned && (USAGE.has(name) || RETENTION.has(name))) {
    for (const key of Object.keys(cleaned)) {
      if (QUESTION.test(key)) delete cleaned[key];
    }
    props = JSON.stringify(cleaned);
  }
  await db
    .prepare(`INSERT INTO events (id, name, props_json, created_at, subject_key) VALUES (?1, ?2, ?3, ?4, ?5)`)
    .bind(crypto.randomUUID(), name, props, new Date().toISOString(), subject)
    .run();
  return new Response(null, { status: 204 });
}

const RETURN_RETAILERS = new Set(['walmart', 'amazon', 'target', 'macys', 'bestbuy']);

/** A server-rendered return lookup. Bench traffic is not a person. The date and the question stay out. */
export async function noteReturnLookup(env: Env, request: Request, retailer: string): Promise<void> {
  const ua = request.headers.get('user-agent') ?? '';
  if (request.headers.get('x-zo-bench') || ua.startsWith('zo-')) return;
  const key = retailer.toLowerCase().replace(/[^a-z]/g, '');
  if (!RETURN_RETAILERS.has(key)) return;
  const db = d1(env);
  if (!db) return;
  const kind = isCrawler(ua) ? 'crawler' : 'human';
  await db
    .prepare(`INSERT INTO events (id, name, props_json, created_at, subject_key) VALUES (?1, ?2, ?3, ?4, ?5)`)
    .bind(crypto.randomUUID(), 'returns_lookup', JSON.stringify({ retailer: key, kind }), new Date().toISOString(), null)
    .run();
}

const ADJUST_RETAILERS = new Set(['walmart', 'amazon', 'target', 'macys', 'bestbuy']);

/** A server-rendered price-adjustment lookup. Bench traffic is not a person. The date, the price, and the question stay out. */
export async function notePriceAdjustLookup(env: Env, request: Request, retailer: string): Promise<void> {
  const ua = request.headers.get('user-agent') ?? '';
  if (request.headers.get('x-zo-bench') || ua.startsWith('zo-')) return;
  const key = retailer.toLowerCase().replace(/[^a-z]/g, '');
  if (!ADJUST_RETAILERS.has(key)) return;
  const db = d1(env);
  if (!db) return;
  const kind = isCrawler(ua) ? 'crawler' : 'human';
  await db
    .prepare(`INSERT INTO events (id, name, props_json, created_at, subject_key) VALUES (?1, ?2, ?3, ?4, ?5)`)
    .bind(crypto.randomUUID(), 'price_adjust_lookup', JSON.stringify({ retailer: key, kind }), new Date().toISOString(), null)
    .run();
}

const NAV_WHERE = { '/': 'home', '/deals': 'deals' } as const;

/** A click from the homepage, the deals page, or an "I bought" answer. Bench traffic is not a person. The question stays out. */
export async function noteReturnNav(env: Env, request: Request): Promise<void> {
  const ua = request.headers.get('user-agent') ?? '';
  if (request.headers.get('x-zo-bench') || ua.startsWith('zo-')) return;
  const referer = request.headers.get('referer');
  if (!referer) return;
  let from: URL;
  try {
    from = new URL(referer);
  } catch {
    return;
  }
  if (from.origin !== new URL(request.url).origin) return;
  const where = NAV_WHERE[from.pathname as keyof typeof NAV_WHERE] ?? (/^\/a\/i-bought-/.test(from.pathname) ? 'answer' : '');
  if (!where) return;
  const db = d1(env);
  if (!db) return;
  const kind = isCrawler(ua) ? 'crawler' : 'human';
  await db
    .prepare(`INSERT INTO events (id, name, props_json, created_at, subject_key) VALUES (?1, ?2, ?3, ?4, ?5)`)
    .bind(crypto.randomUUID(), 'returns_nav', JSON.stringify({ where, kind }), new Date().toISOString(), null)
    .run();
}

/** A click on the vendor help link from a stored how page. Bench traffic is not a person. The question stays out. */
export async function noteHowSource(env: Env, request: Request): Promise<void> {
  const ua = request.headers.get('user-agent') ?? '';
  if (request.headers.get('x-zo-bench') || ua.startsWith('zo-')) return;
  const referer = request.headers.get('referer');
  if (!referer) return;
  let from: URL;
  try {
    from = new URL(referer);
  } catch {
    return;
  }
  if (from.origin !== new URL(request.url).origin) return;
  if (!/^\/how\/[a-z0-9-]{1,140}$/.test(from.pathname)) return;
  const db = d1(env);
  if (!db) return;
  const kind = isCrawler(ua) ? 'crawler' : 'human';
  await db
    .prepare(`INSERT INTO events (id, name, props_json, created_at, subject_key) VALUES (?1, ?2, ?3, ?4, ?5)`)
    .bind(crypto.randomUUID(), 'how_source_outbound', JSON.stringify({ kind }), new Date().toISOString(), null)
    .run();
}
