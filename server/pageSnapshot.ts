/**
 * Reads a cited page so a figure can be checked against it.
 * The body stays in memory for this isolate. It is not written to the database.
 */

import { pricingPageText } from './priceCheck';
import { publicPricingUrl, robotsAllows } from '../shared/priceCheck';

const UA = 'Mozilla/5.0 (compatible; zo-ground/1.0; +https://zo.fyi)';
const MAX_BYTES = 800_000;
const pages = new Map<string, string>();
const robots = new Map<string, string>();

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

async function robotsBody(origin: string): Promise<string | undefined> {
  const cached = robots.get(origin);
  if (cached !== undefined) return cached;
  try {
    const res = await fetch(`${origin}/robots.txt`, {
      headers: { 'user-agent': UA, accept: 'text/plain' },
      redirect: 'manual',
      signal: AbortSignal.timeout(8000),
    });
    if (res.status === 404) {
      robots.set(origin, '');
      return '';
    }
    if (res.status !== 200) return undefined;
    const text = await readLimited(res);
    if (text === undefined) return undefined;
    robots.set(origin, text);
    return text;
  } catch {
    return undefined;
  }
}

/** The page text, when robots.txt allows the fetch. An empty cache entry is a miss we will not retry. */
export async function pageSnapshot(rawUrl: string): Promise<string | undefined> {
  const url = publicPricingUrl(rawUrl);
  if (!url) return undefined;
  const key = url.toString();
  if (pages.has(key)) return pages.get(key) || undefined;
  const rules = await robotsBody(url.origin);
  if (rules === undefined) return undefined;
  if (rules && !robotsAllows(rules, url.pathname || '/', UA)) {
    pages.set(key, '');
    return undefined;
  }
  try {
    const res = await fetch(key, {
      headers: { 'user-agent': UA, accept: 'text/html,text/plain;q=0.9' },
      redirect: 'follow',
      signal: AbortSignal.timeout(8000),
    });
    if (res.status !== 200) {
      pages.set(key, '');
      return undefined;
    }
    const type = (res.headers.get('content-type') ?? '').toLowerCase();
    if (type && !/text\/html|text\/plain|application\/xhtml/.test(type)) {
      pages.set(key, '');
      return undefined;
    }
    const html = await readLimited(res);
    if (html === undefined) return undefined;
    const text = pricingPageText(html);
    pages.set(key, text);
    return text || undefined;
  } catch {
    return undefined;
  }
}
