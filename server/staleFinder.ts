import { BROWSER_UA } from './pages';
import { moneyPresent } from './priceHint';

/**
 * Ten products whose vendor page now shows a 2026 price and no longer shows the old one.
 * A third-party URL is stale when it still shows the old price and not the new one.
 * The vendor site and PriceTrack are never flagged.
 */

export interface StaleTarget {
  product: string;
  plan: string;
  oldPrice: number;
  newPrice: number;
  currency: 'USD' | 'EUR';
  vendorHost: string;
  vendorUrl: string;
  detectedAt: string;
  /** Hosts that belong to the vendor, besides vendorHost. */
  alsoVendor?: readonly string[];
}

export interface StaleHit {
  url: string;
  product: string;
  plan: string;
  oldPrice: number;
  newPrice: number;
  ms: number;
}

export interface StaleMiss {
  product: string;
  plan: string;
  oldPrice: number;
  newPrice: number;
  ms: number;
  checked: number;
}

export interface StaleReport {
  hits: StaleHit[];
  misses: StaleMiss[];
  p50Ms: number;
  flagged: number;
  products: number;
}

export const STALE_TARGETS: readonly StaleTarget[] = [
  { product: 'Clockify', plan: 'CAKE.com Bundle', oldPrice: 12.99, newPrice: 15.99, currency: 'USD', vendorHost: 'clockify.me', vendorUrl: 'https://clockify.me/pricing', detectedAt: '2026-10-06', alsoVendor: ['cake.com'] },
  { product: 'Clockify', plan: 'Enterprise', oldPrice: 11.99, newPrice: 14.99, currency: 'USD', vendorHost: 'clockify.me', vendorUrl: 'https://clockify.me/pricing', detectedAt: '2026-09-03', alsoVendor: ['cake.com'] },
  { product: 'Clockify', plan: 'Pro', oldPrice: 7.99, newPrice: 9.99, currency: 'USD', vendorHost: 'clockify.me', vendorUrl: 'https://clockify.me/pricing', detectedAt: '2026-09-03', alsoVendor: ['cake.com'] },
  { product: 'Clockify', plan: 'Standard', oldPrice: 5.49, newPrice: 6.99, currency: 'USD', vendorHost: 'clockify.me', vendorUrl: 'https://clockify.me/pricing', detectedAt: '2026-09-03', alsoVendor: ['cake.com'] },
  { product: 'Notion', plan: 'Business', oldPrice: 18, newPrice: 20, currency: 'USD', vendorHost: 'notion.com', vendorUrl: 'https://www.notion.com/pricing', detectedAt: '2026-05-15', alsoVendor: ['notion.so'] },
  { product: 'Notibo', plan: 'Pro', oldPrice: 9.99, newPrice: 14.99, currency: 'EUR', vendorHost: 'notibo.net', vendorUrl: 'https://notibo.net', detectedAt: '2026-11-04' },
  { product: 'Docshark', plan: 'Business', oldPrice: 63, newPrice: 67.15, currency: 'USD', vendorHost: 'doc-shark.com', vendorUrl: 'https://doc-shark.com/pricing', detectedAt: '2026-10-06' },
  { product: 'Docshark', plan: 'Team', oldPrice: 23, newPrice: 24.65, currency: 'USD', vendorHost: 'doc-shark.com', vendorUrl: 'https://doc-shark.com/pricing', detectedAt: '2026-10-06' },
  { product: 'Hyperping', plan: 'Essentials', oldPrice: 288, newPrice: 290, currency: 'USD', vendorHost: 'hyperping.io', vendorUrl: 'https://hyperping.io/pricing', detectedAt: '2026-11-06' },
  { product: 'Hyperping', plan: 'Pro', oldPrice: 888, newPrice: 890, currency: 'USD', vendorHost: 'hyperping.io', vendorUrl: 'https://hyperping.io/pricing', detectedAt: '2026-11-06' },
];

export type UrlSearch = (target: StaleTarget) => Promise<string[]>;

/** Pages checked in one /stale/scan request. Three stays under the 50-subrequest cap. */
export const SCAN_BATCH = 3;

/** Third-party URLs gathered per product before the client scans them in batches. */
export const CANDIDATE_CAP = 20;

export function staleQueries(target: StaleTarget): string[] {
  const symbol = target.currency === 'EUR' ? '€' : '$';
  const old = Number.isInteger(target.oldPrice) ? String(target.oldPrice) : target.oldPrice.toFixed(2);
  const name = target.product;
  const plan = target.plan;
  return [
    `${name} ${plan} ${symbol}${old}`,
    `${name} ${symbol}${old} pricing`,
    `${name} ${symbol}${old} review`,
    `${name} alternative ${symbol}${old}`,
    `${name} ${plan} pricing site:g2.com`,
    `${name} pricing site:capterra.com`,
    `${name} ${symbol}${old} site:reddit.com`,
    `${name} ${plan} comparison ${symbol}${old}`,
  ];
}

export function targetAt(index: number): StaleTarget | undefined {
  if (!Number.isInteger(index) || index < 0 || index >= STALE_TARGETS.length) return undefined;
  return STALE_TARGETS[index];
}

export function gatherCandidates(groups: readonly (readonly string[])[], target: StaleTarget, cap = CANDIDATE_CAP): string[] {
  return candidateUrls(groups.flat(), target).slice(0, cap);
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return '';
  }
}

function owned(host: string, target: StaleTarget): boolean {
  const hosts = [target.vendorHost, ...(target.alsoVendor ?? [])];
  return hosts.some((vendor) => host === vendor || host.endsWith(`.${vendor}`));
}

export function candidateUrls(urls: readonly string[], target: StaleTarget): string[] {
  const kept: string[] = [];
  for (const url of urls) {
    const host = hostOf(url);
    if (!host) continue;
    if (host === 'pricetrack.dev' || host.endsWith('.pricetrack.dev')) continue;
    if (host === 'zo.fyi' || host.endsWith('.zo.fyi')) continue;
    if (host === 'google.com' || host.endsWith('.google.com')) continue;
    if (owned(host, target)) continue;
    if (host === 'duckduckgo.com' || host.endsWith('.duckduckgo.com')) continue;
    if (kept.includes(url)) continue;
    kept.push(url);
  }
  return kept;
}

export function pagePlain(raw: string): string {
  return raw
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .slice(0, 80_000);
}

/** The vendor page states the new price and no longer states the old one. */
export function vendorMoved(text: string, target: StaleTarget): boolean {
  return moneyPresent(text, target.newPrice) && !moneyPresent(text, target.oldPrice);
}

function planLabels(plan: string): string[] {
  const words = plan.split(/[^A-Za-z0-9.]+/).filter((word) => word.length >= 5);
  return words.length ? words : [plan];
}

function escapeRe(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** The plan name sits next to this price, and the price is not a savings claim. */
function priceBesideLabel(text: string, label: string, amount: number): boolean {
  const body = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
  const dotted = body.replace('.', '\\.');
  const money = `(?:\\$|€|\\bUSD\\b|\\bEUR\\b)\\s?${dotted}(?!\\d)`;
  const bare = Number.isInteger(amount) ? '' : `|(?<![\\d.])${dotted}(?!\\d)`;
  const radius = label.length >= 5 ? 140 : 80;
  const re = new RegExp(`(?<![a-z0-9])${escapeRe(label)}(?![a-z0-9])(?:[\\s\\S]{0,${radius}}?)(?:${money}${bare})`, 'i');
  const match = re.exec(text);
  if (!match) return false;
  const before = text.slice(Math.max(0, match.index), match.index + match[0].length);
  const priceAt = before.search(new RegExp(`(?:\\$|€|\\bUSD\\b|\\bEUR\\b)\\s?${dotted}|(?<![\\d.])${dotted}`, 'i'));
  const lead = before.slice(Math.max(0, priceAt - 40), priceAt);
  return !/sav(?:e|ing|ings)|discount|cheaper/i.test(lead);
}

export function isStalePage(text: string, target: StaleTarget): boolean {
  if (!text.toLowerCase().includes(target.product.toLowerCase())) return false;
  if (!moneyPresent(text, target.oldPrice)) return false;
  if (moneyPresent(text, target.newPrice)) return false;
  return planLabels(target.plan).some((label) => priceBesideLabel(text, label, target.oldPrice));
}

function decodeUrls(html: string): string[] {
  const urls: string[] = [];
  for (const match of html.matchAll(/uddg=([^"&\s]+)/g)) {
    try {
      const decoded = decodeURIComponent(match[1] ?? '');
      if (!decoded.startsWith('http')) continue;
      if (!urls.includes(decoded)) urls.push(decoded);
    } catch {
      continue;
    }
  }
  return urls;
}

export async function vendorStatus(target: StaleTarget): Promise<boolean> {
  try {
    return vendorMoved(await readPage(target.vendorUrl), target);
  } catch {
    return false;
  }
}

export interface ScanRow {
  url: string;
  stale: boolean;
}

/** Fetch at most one batch. The caller sends the next three URLs. */
export async function inspectPages(target: StaleTarget, urls: readonly string[]): Promise<ScanRow[]> {
  const batch = candidateUrls(urls, target).slice(0, SCAN_BATCH);
  return Promise.all(batch.map(async (url) => {
    try {
      return { url, stale: isStalePage(await readPage(url), target) };
    } catch {
      return { url, stale: false };
    }
  }));
}

async function readPage(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: { 'User-Agent': BROWSER_UA, Accept: 'text/html' },
    signal: AbortSignal.timeout(5000),
    redirect: 'follow',
  });
  if (!res.ok) return '';
  const type = res.headers.get('content-type') ?? '';
  if (type && !/html|text|xml|json/i.test(type)) return '';
  return pagePlain(await res.text());
}

export async function ddgSearch(target: StaleTarget): Promise<string[]> {
  const symbol = target.currency === 'EUR' ? '€' : '$';
  const old = Number.isInteger(target.oldPrice) ? String(target.oldPrice) : target.oldPrice.toFixed(2);
  const q = `${target.product} ${target.plan} ${symbol}${old} pricing -site:${target.vendorHost}`;
  const res = await fetch(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(q)}`, {
    headers: { 'User-Agent': BROWSER_UA, Accept: 'text/html' },
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) return [];
  return decodeUrls(await res.text());
}

export interface StaleLimits {
  /** Third-party pages fetched per product. A Pages request stays under the 50-subrequest cap at 2. */
  pages: number;
  retryVendor: boolean;
}

async function oneTarget(target: StaleTarget, findUrls: UrlSearch, limits: StaleLimits): Promise<{ hit?: StaleHit; miss: StaleMiss }> {
  const started = Date.now();
  let checked = 0;
  try {
    let vendor = await readPage(target.vendorUrl);
    if (!vendorMoved(vendor, target) && limits.retryVendor) vendor = await readPage(target.vendorUrl);
    if (!vendorMoved(vendor, target)) {
      return { miss: { product: target.product, plan: target.plan, oldPrice: target.oldPrice, newPrice: target.newPrice, ms: Date.now() - started, checked } };
    }
    const urls = candidateUrls(await findUrls(target), target).slice(0, limits.pages);
    const pages = await Promise.all(urls.map(async (url) => {
      try {
        return { url, text: await readPage(url) };
      } catch {
        return { url, text: '' };
      }
    }));
    checked = pages.length;
    for (const page of pages) {
      if (!isStalePage(page.text, target)) continue;
      return {
        hit: { url: page.url, product: target.product, plan: target.plan, oldPrice: target.oldPrice, newPrice: target.newPrice, ms: Date.now() - started },
        miss: { product: target.product, plan: target.plan, oldPrice: target.oldPrice, newPrice: target.newPrice, ms: Date.now() - started, checked },
      };
    }
  } catch {
    checked = checked;
  }
  return { miss: { product: target.product, plan: target.plan, oldPrice: target.oldPrice, newPrice: target.newPrice, ms: Date.now() - started, checked } };
}

function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2) return sorted[mid] ?? 0;
  return ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
}

export async function runStaleFinder(
  targets: readonly StaleTarget[] = STALE_TARGETS,
  findUrls: UrlSearch = ddgSearch,
  limits: StaleLimits = { pages: 2, retryVendor: false },
): Promise<StaleReport> {
  const hits: StaleHit[] = [];
  const misses: StaleMiss[] = [];
  const queue = [...targets];
  const workers = Array.from({ length: Math.min(3, queue.length) }, async () => {
    for (;;) {
      const target = queue.shift();
      if (!target) return;
      const row = await oneTarget(target, findUrls, limits);
      if (row.hit) hits.push(row.hit);
      else misses.push(row.miss);
    }
  });
  await Promise.all(workers);
  const times = targets.map((target) => {
    const hit = hits.find((row) => row.product === target.product && row.plan === target.plan);
    const miss = misses.find((row) => row.product === target.product && row.plan === target.plan);
    return hit?.ms ?? miss?.ms ?? 0;
  });
  return { hits, misses, p50Ms: median(times), flagged: hits.length, products: targets.length };
}
