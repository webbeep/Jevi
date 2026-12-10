/**
 * Fetches one public pricing page, reads plan names and prices, and drops the body.
 * The event stores the domain and whether the visitor is a person or a crawler.
 */

import { isCrawler } from '../shared/crawler';
import {
  PRICE_CHECK_UA,
  extractReadPrices,
  pricingDomain,
  publicPricingUrl,
  robotsAllows,
  type ReadPrice,
} from '../shared/priceCheck';
import { d1 } from './auth/env';
import type { Env } from './util';

const WINDOW_MS = 10 * 60 * 1000;
const DOMAIN_LIMIT = 8;
const VISITOR_LIMIT = 20;
const MAX_BYTES = 800_000;
const hops = new Map<string, number[]>();

function allow(key: string, limit: number, now: number): boolean {
  const prev = (hops.get(key) ?? []).filter((at) => now - at < WINDOW_MS);
  if (prev.length >= limit) {
    hops.set(key, prev);
    return false;
  }
  prev.push(now);
  hops.set(key, prev);
  return true;
}

/** True when this domain and visitor are still inside the short window. The path is not a key. */
export function takePriceCheckSlot(domain: string, visitor: string, now: number): boolean {
  return allow(`d:${domain}`, DOMAIN_LIMIT, now) && allow(`v:${visitor}`, VISITOR_LIMIT, now);
}

/** Clears the in-memory limit. Tests use this. */
export function resetPriceCheckLimit(): void {
  hops.clear();
}

async function visitorKey(request: Request): Promise<string> {
  const ip = request.headers.get('cf-connecting-ip') ?? request.headers.get('x-forwarded-for') ?? '';
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ip));
  return [...new Uint8Array(digest)].slice(0, 8).map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function readLimited(res: Response): Promise<string | undefined> {
  if (!res.body) return '';
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const step = await reader.read();
    if (step.done) break;
    size += step.value.byteLength;
    if (size > MAX_BYTES) {
      await reader.cancel();
      return undefined;
    }
    chunks.push(step.value);
  }
  const all = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    all.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(all);
}

export function pricingPageText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<\/(?:tr|p|li|h\d|div|td|th)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&#36;/g, '$')
    .replace(/&#163;|&pound;/g, '£');
}

async function fetchText(url: string): Promise<{ status: number; text: string; type: string } | undefined> {
  const res = await fetch(url, {
    method: 'GET',
    redirect: 'manual',
    headers: { 'user-agent': PRICE_CHECK_UA, accept: 'text/html,text/plain;q=0.9' },
    signal: AbortSignal.timeout(8000),
  });
  if (res.status >= 300 && res.status < 400) {
    return { status: res.status, text: '', type: res.headers.get('location') ?? '' };
  }
  const type = (res.headers.get('content-type') ?? '').toLowerCase();
  const text = await readLimited(res);
  if (text === undefined) return undefined;
  return { status: res.status, text, type };
}

export interface FetchedPrices {
  kind: 'ok' | 'empty' | 'robots' | 'later' | 'bad' | 'down';
  domain: string;
  rows: ReadPrice[];
  pageUrl: string;
}

/** Reads the pasted page when robots.txt allows it. The body is not returned or stored. */
export async function fetchPricingPage(request: Request, rawUrl: string, now = Date.now()): Promise<FetchedPrices> {
  const url = publicPricingUrl(rawUrl);
  if (!url) return { kind: 'bad', domain: '', rows: [], pageUrl: '' };
  const domain = pricingDomain(url);
  const visitor = await visitorKey(request);
  if (!takePriceCheckSlot(domain, visitor, now)) {
    return { kind: 'later', domain, rows: [], pageUrl: '' };
  }
  let current = url;
  for (let hop = 0; hop < 3; hop++) {
    const robotsUrl = `${current.origin}/robots.txt`;
    let robots = '';
    try {
      const robotsRes = await fetchText(robotsUrl);
      if (!robotsRes || (robotsRes.status !== 200 && robotsRes.status !== 404)) return { kind: 'down', domain, rows: [], pageUrl: '' };
      if (robotsRes.status === 200) {
        if (robotsRes.type && !/text\/plain|text\/html|octet-stream/.test(robotsRes.type)) return { kind: 'down', domain, rows: [], pageUrl: '' };
        robots = robotsRes.text;
      }
    } catch {
      return { kind: 'down', domain, rows: [], pageUrl: '' };
    }
    if (robots && !robotsAllows(robots, current.pathname || '/', PRICE_CHECK_UA)) {
      return { kind: 'robots', domain, rows: [], pageUrl: '' };
    }
    let page: { status: number; text: string; type: string } | undefined;
    try {
      page = await fetchText(current.toString());
    } catch {
      return { kind: 'down', domain, rows: [], pageUrl: '' };
    }
    if (!page) return { kind: 'down', domain, rows: [], pageUrl: '' };
    if (page.status >= 300 && page.status < 400) {
      const next = publicPricingUrl(new URL(page.type, current).toString());
      if (!next) return { kind: 'bad', domain, rows: [], pageUrl: '' };
      current = next;
      continue;
    }
    if (page.status !== 200) return { kind: 'down', domain, rows: [], pageUrl: '' };
    if (page.type && !/text\/html|text\/plain|application\/xhtml/.test(page.type)) {
      return { kind: 'empty', domain, rows: [], pageUrl: current.toString() };
    }
    const rows = extractReadPrices(pricingPageText(page.text));
    return { kind: rows.length ? 'ok' : 'empty', domain, rows, pageUrl: current.toString() };
  }
  return { kind: 'down', domain, rows: [], pageUrl: '' };
}

/** Logs the check. The props are the domain and human or crawler. The path is not stored. */
export async function logPriceCheck(request: Request, env: Env, domain: string): Promise<void> {
  if (!domain) return;
  const db = d1(env);
  if (!db) return;
  const kind = isCrawler(request.headers.get('user-agent')) ? 'crawler' : 'human';
  const props = JSON.stringify({ kind, domain });
  await db
    .prepare(`INSERT INTO events (id, name, props_json, created_at, subject_key) VALUES (?1, 'price_check', ?2, ?3, ?4)`)
    .bind(crypto.randomUUID(), props, new Date().toISOString(), null)
    .run();
}
