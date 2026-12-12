/**
 * Price pages from the vendor, issuer, and maker pages the cards already read.
 * A page is kept only when that page shows the dollar. Nothing here is a one-off price.
 */

import { statedRateLines } from './askedTerm';
import { annualFeeNear } from './issuerFee';
import { ISSUER_CARDS } from './issuerCatalog';
import { pageFromCardFee } from './cardFee';
import { BROWSER_UA } from './pages';
import { launchPrice, makerNewsPages } from './phonePrice';
import { plansIn, pricingExcerpt } from './vendorPrice';
import { VENDOR_PAGES, type VendorPage } from './vendorCatalog';
import { d1 } from './auth/env';
import { deviceHash } from './auth/device';
import type { Env } from './util';
import type { AnswerCard, CardNode } from '../shared/card';
import { citedFigure } from '../shared/citedFigure';
import { quoteAround } from '../shared/ground';
import { amountAppears, junkSlug, moneyText, ownHost, plansChangedOn, priceSlug, questionTitle, settlePrices, type PricePage, type PricePeriod } from '../shared/pricePage';
import { seatVendors } from '../shared/seatMath';
import { annotateSplits, hubspotPages, isFeeAmount, type HubPayload } from './priceSplit';
import { vendorsNamed } from './vendorCatalog';

export const PRICE_CAP = 300;
const BATCH = 8;

const DDL = `CREATE TABLE IF NOT EXISTS price_pages (
  slug TEXT PRIMARY KEY NOT NULL,
  product TEXT NOT NULL,
  plan TEXT NOT NULL,
  amount REAL NOT NULL,
  period TEXT NOT NULL,
  vendor_url TEXT NOT NULL,
  checked TEXT NOT NULL
)`;

const LANDINGS = `CREATE TABLE IF NOT EXISTS price_landings (
  ref TEXT NOT NULL,
  subject TEXT NOT NULL,
  path TEXT,
  PRIMARY KEY (ref, subject)
)`;

const LANDING_PATHS = `CREATE TABLE IF NOT EXISTS landing_paths (
  path TEXT NOT NULL,
  kind TEXT NOT NULL,
  label TEXT NOT NULL,
  hits INTEGER NOT NULL,
  PRIMARY KEY (path, kind, label)
)`;

const CRAWLERS = `CREATE TABLE IF NOT EXISTS crawler_counts (
  bot TEXT PRIMARY KEY NOT NULL,
  hits INTEGER NOT NULL
)`;

const GONE = `CREATE TABLE IF NOT EXISTS price_gone (
  slug TEXT PRIMARY KEY NOT NULL
)`;

/** The dollar next to this plan is the yearly rate when that same window says billed yearly. */
function sameMoney(shown: string, amount: number): boolean {
  const value = Number(shown);
  return Number.isFinite(value) && (value === amount || value.toFixed(2) === amount.toFixed(2));
}

/** True when this plan's own dollar is the one the page calls billed yearly, not a yearly total and not the monthly price beside it. */
export function priceIsYearly(plain: string, plan: string, amount: number): boolean {
  const text = plain.replace(/[.#:@a-z-]*\{[^}]*\}/gi, ' ').replace(/\s+/g, ' ');
  const marker = /billed\s+(?:yearly|annually)|paying\s+annually|paid\s+annually/gi;
  const planRe = new RegExp(`\\b${plan.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
  for (const hit of text.matchAll(marker)) {
    const start = hit.index ?? 0;
    const after = text.slice(start, start + 56);
    const before = text.slice(Math.max(0, start - 120), start);
    if (!planRe.test(text.slice(Math.max(0, start - 240), start))) continue;
    if (/a year|per year/i.test(after)) continue;
    const afterDollar = after.match(/\$\s?(\d+(?:\.\d{1,2})?)/);
    const perMonthAfter = afterDollar && /per month|\/\s?mo|a month/i.test(after);
    const beforeDollar = perMonthAfter ? undefined : [...before.matchAll(/\$\s?(\d+(?:\.\d{1,2})?)/g)].at(-1);
    const chosen = (perMonthAfter ? afterDollar?.[1] : undefined) ?? beforeDollar?.[1];
    if (!chosen || !sameMoney(chosen, amount)) continue;
    const gap = perMonthAfter ? after : before;
    if (/billed\s+monthly|paying\s+monthly|paid\s+monthly/i.test(gap)) continue;
    return true;
  }
  return false;
}

function planLabel(product: string, label: string, annual: boolean): string {
  const stripped = label.replace(/[()]/g, ' ').replace(new RegExp(`\\b${product.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'ig'), ' ').replace(/\s+/g, ' ').trim();
  const base = stripped || label.trim();
  if (/^(monthly|annual|price|listed)$/i.test(base)) return '';
  if (annual && !/\bannual\b/i.test(base)) return `${base} annual`;
  return base;
}

function draft(product: string, plan: string, amount: number, period: PricePeriod, vendorUrl: string, html: string, checked: string): PricePage | undefined {
  if (!plan || /^(monthly|annual|price|listed)$/i.test(plan)) return undefined;
  if (!amountAppears(html, amount)) return undefined;
  if (isFeeAmount(html, amount)) return undefined;
  const slug = priceSlug(product, plan);
  if (!slug || junkSlug(slug)) return undefined;
  if (!Number.isFinite(amount) || amount < 0 || amount > 100000) return undefined;
  return { slug, product, plan, amount, period, vendorUrl, checked };
}

/** Monthly and annual rates the vendor page states, plus a plan price sitting next to a monthly label. */
export async function pagesFromVendor(vendor: VendorPage, html: string, checked: string): Promise<PricePage[]> {
  const product = vendor.names[0] ?? vendor.id;
  const plain = html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const stated = await statedRateLines(vendor.id, html);
  const out: PricePage[] = [];
  const seen = new Set<string>();
  const named = new Set<string>();
  const keep = (page: PricePage | undefined) => {
    if (!page || seen.has(page.slug)) return;
    if (vendor.id === 'spotify' && (page.amount === 0 || /^(menu|usa|view|view all|cancel)$/i.test(page.plan))) return;
    seen.add(page.slug);
    out.push(page);
  };
  for (const match of stated.matchAll(/^(.+?) billed (monthly|annually) \$(\d+(?:\.\d{2})?)/gm)) {
    const label = match[1]!.replace(/\s+per\s+.*/i, '').trim();
    const amount = Number(match[3]);
    if (!label || !Number.isFinite(amount)) continue;
    if (/^free$/i.test(label) && amount !== 0) continue;
    named.add(label.toLowerCase());
    const plan = planLabel(product, label, match[2] === 'annually');
    keep(draft(product, plan, amount, 'month', vendor.url, html, checked));
  }
  for (const line of pricingExcerpt(html).split('\n')) {
    if (!/\/\s?mo|per month|a month|billed monthly/i.test(line)) continue;
    const yearlyLine = /billed\s+(?:yearly|annually)|paying\s+annually|paid\s+annually/i.test(line) && !/billed\s+monthly|paying\s+monthly|paid\s+monthly/i.test(line);
    for (const plan of plansIn(line)) {
      if (named.has(plan.plan.toLowerCase())) continue;
      if (/^free$/i.test(plan.plan) && plan.amount !== 0) continue;
      const yearly = yearlyLine || priceIsYearly(plain, plan.plan, plan.amount);
      named.add(yearly ? `${plan.plan.toLowerCase()} annual` : plan.plan.toLowerCase());
      keep(draft(product, planLabel(product, plan.plan, yearly), plan.amount, 'month', vendor.url, html, checked));
    }
  }
  for (const seat of seatPrices(html)) {
    if (named.has(seat.plan.toLowerCase()) && out.some((page) => page.plan.toLowerCase() === seat.plan.toLowerCase() && page.amount === seat.amount)) continue;
    named.add(seat.plan.toLowerCase());
    keep(draft(product, planLabel(product, seat.plan, false), seat.amount, 'month', vendor.url, html, checked));
  }
  for (const pair of regularMonthly(html)) {
    if (named.has(pair.plan.toLowerCase())) continue;
    named.add(pair.plan.toLowerCase());
    if (pair.annual !== undefined && pair.annual !== pair.amount) {
      keep(draft(product, planLabel(product, pair.plan, true), pair.annual, 'month', vendor.url, html, checked));
    }
    keep(draft(product, planLabel(product, pair.plan, false), pair.amount, 'month', vendor.url, html, checked));
  }
  for (const basis of basisFromPage(html)) {
    if (basis.monthly !== undefined) {
      named.add(basis.plan.toLowerCase());
      keep(draft(product, planLabel(product, basis.plan, false), basis.monthly, 'month', vendor.url, html, checked));
    }
    if (basis.yearly !== undefined) {
      named.add(basis.plan.toLowerCase());
      named.add(`${basis.plan.toLowerCase()} annual`);
      keep(draft(product, planLabel(product, basis.plan, true), basis.yearly, 'month', vendor.url, html, checked));
    }
  }
  const yearlyAmounts = new Set(out.filter((page) => /\bannual$/i.test(page.plan)).map((page) => page.amount));
  for (const pair of monthPairs(html)) {
    if (named.has(pair.plan.toLowerCase())) continue;
    if (yearlyAmounts.has(pair.amount)) continue;
    named.add(pair.plan.toLowerCase());
    if (pair.annual !== undefined && pair.annual !== pair.amount) {
      keep(draft(product, planLabel(product, pair.plan, true), pair.annual, 'month', vendor.url, html, checked));
    }
    keep(draft(product, planLabel(product, pair.plan, false), pair.amount, 'month', vendor.url, html, checked));
  }
  const totals = new Set([...plain.matchAll(/Total of \$(\d+(?:\.\d{2})?)/gi)].map((match) => Number(match[1])));
  const kept = out.filter((page) => {
    if (!totals.has(page.amount)) return true;
    const base = page.plan.replace(/\s+annual$/i, '').toLowerCase();
    return !out.some((other) => other.plan.replace(/\s+annual$/i, '').toLowerCase() === base && other.amount < page.amount);
  });
  const annotated = annotateSplits(kept, html, product, vendor.url, checked);
  for (const row of namedBeside(html)) {
    if (/^free$/i.test(row.plan) && row.amount !== 0) continue;
    const key = row.annual ? `${row.plan.toLowerCase()} annual` : row.plan.toLowerCase();
    if (named.has(key)) continue;
    const page = draft(product, planLabel(product, row.plan, row.annual), row.amount, 'month', vendor.url, html, checked);
    if (!page || annotated.some((item) => item.slug === page.slug)) continue;
    named.add(key);
    annotated.push(page);
  }
  const labeled = annotated.map((page) => {
    if (/\bannual$/i.test(page.plan)) return page;
    if (!priceIsYearly(plain, page.plan, page.amount)) return page;
    return draft(product, planLabel(product, page.plan, true), page.amount, page.period, vendor.url, html, checked) ?? page;
  });
  const priced = labeled.filter((page) => {
    if (!/\bannual$/i.test(page.plan)) {
      const annual = labeled.find((other) => other.plan.toLowerCase() === `${page.plan.toLowerCase()} annual`);
      if (annual && annual.amount === page.amount) return false;
    }
    if (!totals.has(page.amount)) return true;
    const base = page.plan.replace(/\s+annual$/i, '').toLowerCase();
    return !annotated.some((other) => other.plan.replace(/\s+annual$/i, '').toLowerCase() === base && other.amount < page.amount);
  });
  const plans = vendor.id === 'spotify'
    ? priced.filter((page) => page.amount !== 0 && !/^(menu|usa|view|view all|cancel)$/i.test(page.plan))
    : priced;
  return settlePrices(plans);
}

const SKIP_PLAN = new Set(['starting', 'select', 'save', 'monthly', 'annual', 'yearly', 'price', 'plan', 'popular', 'for', 'email', 'month', 'the', 'and', 'with', 'new', 'get', 'try', 'usd', 'per', 'user', 'regular']);

const ASIDE = new Set(`${[...SKIP_PLAN].join(' ')} plans most billed billing included everything from now sign log add our available when that this page pricing seat seats started start buy contact sales custom includes include your you are is at of an to on in up or by its it was be total fee fees credit credits prize`.split(' '));

function contentWord(word: string): boolean {
  const clean = word.replace(/^[^A-Za-z0-9+]+|[^A-Za-z0-9+]+$/g, '');
  return clean.length > 0 && clean !== '&' && !ASIDE.has(clean.toLowerCase());
}

function capitalWord(word: string): boolean {
  const clean = word.replace(/^[^A-Za-z0-9+]+|[^A-Za-z0-9+]+$/g, '');
  return /^[A-Z]/.test(clean);
}

/** The plan name sitting against a price: the nearest capitalized words, plus one tier word across a single filler. */
export function nameBeside(before: string): string | undefined {
  const sentence = before.split(/[.!?]/).at(-1) ?? before;
  const raw = sentence.split(/\s+/).slice(-12).map((word) => word.replace(/^[^A-Za-z0-9+&]+|[^A-Za-z0-9+&]+$/g, '')).filter(Boolean);
  let index = raw.length - 1;
  while (index >= 0 && !contentWord(raw[index]!)) index -= 1;
  if (index < 0) return undefined;
  const kept: string[] = [];
  if (!capitalWord(raw[index]!)) {
    if (index > 0 && capitalWord(raw[index - 1]!) && contentWord(raw[index - 1]!)) {
      kept.unshift(raw[index]!);
      index -= 1;
    } else {
      for (let back = index; back >= 0 && index - back < 6; back -= 1) {
        if (capitalWord(raw[back]!) && contentWord(raw[back]!)) return raw[back];
      }
      return undefined;
    }
  }
  while (index >= 0 && kept.length < 4) {
    const word = raw[index]!;
    if (word === '&') {
      index -= 1;
      continue;
    }
    if (capitalWord(word) && contentWord(word)) {
      kept.unshift(word);
      index -= 1;
      continue;
    }
    break;
  }
  if (index >= 0 && !contentWord(raw[index]!)) {
    const prev = index - 1;
    if (prev >= 0 && capitalWord(raw[prev]!) && contentWord(raw[prev]!)) kept.unshift(raw[prev]!);
  }
  const name = kept.filter((word) => !/^\d+$/.test(word)).join(' ').trim();
  if (name.length < 2) return undefined;
  if (name.length < 3 && !/^[A-Z]{2}$/.test(name)) return undefined;
  return name;
}

function nameAfterPrice(after: string): string | undefined {
  const words = after.split(/\s+/).slice(0, 16).map((word) => word.replace(/[^A-Za-z0-9+]/g, '')).filter(Boolean);
  let sawLower = false;
  for (let i = 0; i < words.length; i += 1) {
    const clean = words[i]!;
    if (!/^[A-Z]/.test(clean)) {
      if (/^[a-z]/.test(clean)) sawLower = true;
      continue;
    }
    if (ASIDE.has(clean.toLowerCase())) continue;
    const next = words[i + 1];
    if (sawLower && next && /^[a-z]/.test(next)) continue;
    return clean;
  }
  return undefined;
}

/**
 * A plan price the page states next to its name, including a $0 tier and an add-on.
 * The name is whatever the page prints beside the dollar. Usage rates are left out.
 */
export function namedBeside(raw: string): { plan: string; amount: number; annual: boolean; each?: 'user' | 'seat' }[] {
  const plain = raw.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
  const out: { plan: string; amount: number; annual: boolean; each?: 'user' | 'seat' }[] = [];
  const seen = new Set<string>();
  const money = /\$\s?(\d{1,4}(?:,\d{3})*(?:\.\d{2})?)/g;
  for (const match of plain.matchAll(money)) {
    const amount = Number(match[1]!.replace(/,/g, ''));
    if (!Number.isFinite(amount) || amount < 0 || amount > 5000) continue;
    const at = match.index ?? 0;
    const nextDollar = plain.indexOf('$', at + 1);
    const after = plain.slice(at, nextDollar > at ? Math.min(nextDollar, at + 180) : at + 180);
    const soon = after.slice(0, 24);
    if (/per\s+(?:hour|gb|million)|in credits|prize/i.test(soon)) continue;
    const before = plain.slice(Math.max(0, at - 96), at);
    const sentence = (before.split(/[.!?]/).at(-1) ?? before).split('$').at(-1) ?? before;
    if (/total of\s*$/i.test(sentence)) continue;
    const planish = /\/\s?mo(?:nth)?|per\s+month|a\s+month|per\s+user|per\s+seat|\/\s*seat|\/\s*user|billed/i.test(after);
    const namedHere = nameBeside(sentence);
    if (!planish && amount !== 0 && !namedHere) continue;
    const annual = /billed\s+(?:annually|yearly)/i.test(`${sentence} ${after}`) && !/billed\s+monthly/i.test(after);
    const each = /per\s+user|\/\s*user/i.test(after) ? 'user' as const : /per\s+seat|\/\s*seat/i.test(after) ? 'seat' as const : undefined;
    const credit = /\$\s?[\d.,]+\s+included\b/.test(after);
    const plan = credit ? nameAfterPrice(after) : (namedHere ?? ((planish || amount === 0) ? nameAfterPrice(after) : undefined));
    if (!plan) continue;
    const key = `${plan.toLowerCase()}|${annual ? 'year' : 'month'}|${amount}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ plan, amount, annual, each });
  }
  return out;
}

function cleanPlan(plan: string): string | undefined {
  const kept = plan.split(/\s+/).filter((word) => !['recommended', 'popular', 'best'].includes(word.toLowerCase()));
  const name = kept.join(' ').trim();
  const words = name.split(/\s+/).map((word) => word.toLowerCase());
  const skip = (word: string) => SKIP_PLAN.has(word) || word === 'base' || word === 'total' || word === 'cost';
  if (name.length < 3 || words.length === 0 || words.every(skip)) return undefined;
  return name;
}

/** "$12 seat / month" is the per-seat price. "Total of $120" for ten seats is not. */
export function seatPrices(raw: string): { plan: string; amount: number }[] {
  const plain = raw.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const out: { plan: string; amount: number }[] = [];
  const seen = new Set<string>();
  const re = /\b([A-Z][A-Za-z]{2,20})\s+\$\s?(\d+(?:\.\d{2})?)\s+seat\s*\/\s*month/g;
  for (const match of plain.matchAll(re)) {
    const plan = cleanPlan(match[1]!.trim());
    const amount = Number(match[2]);
    if (!plan || !Number.isFinite(amount) || amount <= 0) continue;
    const key = `${plan.toLowerCase()}|${amount}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ plan, amount });
  }
  return out;
}

/** "Core $9 Regular price $12 user / mo" — the regular price is the monthly rate. */
export function regularMonthly(raw: string): { plan: string; amount: number; annual?: number }[] {
  const plain = raw.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const out: { plan: string; amount: number; annual?: number }[] = [];
  const seen = new Set<string>();
  const re = /\b([A-Z][A-Za-z]{2,20})(?:\s+(?:Most|Popular)){0,2}\s+\$\s?(\d+(?:\.\d{2})?)\s+Regular price\s+\$\s?(\d+(?:\.\d{2})?)\s+user\s*\/\s*mo/g;
  for (const match of plain.matchAll(re)) {
    const plan = cleanPlan(match[1]!.trim());
    if (!plan || seen.has(plan.toLowerCase())) continue;
    const annual = Number(match[2]);
    const amount = Number(match[3]);
    if (!Number.isFinite(amount) || amount <= 0) continue;
    seen.add(plan.toLowerCase());
    out.push({ plan, amount, annual: Number.isFinite(annual) && annual > 0 && annual !== amount ? annual : undefined });
  }
  return out;
}

export interface BasisRate {
  plan: string;
  monthly?: number;
  yearly?: number;
}

/**
 * Monthly and yearly figures the vendor page states as different fields.
 * A yearly toggle's shown per-month price is the yearly field, not the monthly one.
 */
export function basisFromPage(raw: string): BasisRate[] {
  const out: BasisRate[] = [];
  const seen = new Set<string>();
  const keep = (plan: string, monthly?: number, yearly?: number) => {
    const name = cleanPlan(plan);
    if (!name) return;
    const key = name.toLowerCase();
    if (seen.has(key)) return;
    const month = monthly !== undefined && (monthly > 0 || (monthly === 0 && /^free$/i.test(name))) ? monthly : undefined;
    const year = yearly !== undefined && yearly > 0 ? yearly : undefined;
    if (month === undefined && year === undefined) return;
    seen.add(key);
    out.push({ plan: name, monthly: month, yearly: year });
  };
  const glance = /\*\*([A-Z][A-Za-z0-9+]{1,24})\*\*[^\n]{0,180}?\*\*\$(\d+(?:\.\d{2})?)\/mo\*\*\s+billed annually[^\n]{0,90}?\(or\s+\*\*\$(\d+(?:\.\d{2})?)\/mo\*\*\s+monthly\)/gi;
  for (const match of raw.matchAll(glance)) keep(match[1]!, Number(match[3]), Number(match[2]));
  const toggle = (word: string) => new RegExp(`aria-checked="true"[^>]{0,240}>\\s*(?:<span[^>]*>)?\\s*${word}`, 'i').test(raw);
  const yearlyOn = toggle('Yearly') && !toggle('Monthly');
  const monthlyOn = toggle('Monthly') && !toggle('Yearly');
  const cards = /<h3[^>]*>\s*([^<]+?)\s*<\/h3>\s*<p[^>]*>\s*\$(\d+(?:\.\d{2})?)\s*\/\s*month\s*<\/p>/gi;
  for (const match of raw.matchAll(cards)) {
    const amount = Number(match[2]);
    if (yearlyOn && !monthlyOn) keep(match[1]!, undefined, amount);
    else if (monthlyOn && !yearlyOn) keep(match[1]!, amount, undefined);
  }
  const yearlyLabel = /<h2[^>]*>\s*([^<]+?)\s*<\/h2>[\s\S]{0,500}?\$(\d+(?:\.\d{2})?)\s*<\/p>\s*<p[^>]*>\s*\/mo\s*<\/p>[\s\S]{0,160}?Yearly billing/gi;
  for (const match of raw.matchAll(yearlyLabel)) keep(match[1]!, undefined, Number(match[2]));
  if (monthlyOn && !yearlyOn && /Self-serve/i.test(raw)) {
    const self = raw.match(/Self-serve[\s\S]{0,2500}?[^+\d]\$(\d+(?:\.\d{2})?)\s*<\/span>\s*<span[^>]*>\s*\/month/i);
    if (self) keep('Self-serve', Number(self[1]), undefined);
  }
  const starting = /([A-Z][A-Za-z0-9+]{2,24})\s+([A-Z][A-Za-z0-9+]{2,24})\s+Starting price\s+\(up to [\d,]+ subscribers\)\s+\$(\d+(?:\.\d{2})?)\s*\/\s*month\s+\$(\d+(?:\.\d{2})?)\s*\/\s*month/i;
  const plain = raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const start = plain.match(starting);
  if (start) {
    keep(start[1]!, Number(start[3]), undefined);
    keep(start[2]!, Number(start[4]), undefined);
  }
  const extra = plain.match(/\+\$(\d+(?:\.\d{2})?)\s*\/\s*mo(?:nth)?\s+per extra user/i);
  if (extra) keep('Extra user', Number(extra[1]), undefined);
  const freeLine = raw.match(/\*\*Free\*\*[^\n]{0,160}?\*\*\$0\*\*/);
  if (freeLine) keep('Free', 0, undefined);
  readTierTable(raw, keep);
  return out;
}

/** A markdown table that names monthly and annual-per-month columns for each plan. */
function readTierTable(raw: string, keep: (plan: string, monthly?: number, yearly?: number) => void): void {
  const lines = raw.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const header = lines[i]!.split('|').slice(1, -1).map((cell) => cell.trim());
    if (header.length < 4) continue;
    const cols = header.map((cell) => cell.toLowerCase());
    const monthly = cols.some((cell) => cell.includes('monthly'));
    const perMonth = cols.some((cell) => cell.includes('annual') && (cell.includes('/mo') || cell.includes('per mo')));
    if (!monthly || !perMonth) continue;
    const fields: { index: number; plan: string; kind: 'month' | 'year' }[] = [];
    cols.forEach((cell, index) => {
      const plan = header[index]!.split(/[—–-]/)[0]!.trim();
      if (!plan || plan.length < 3) return;
      if (cell.includes('monthly') && !cell.includes('annual')) fields.push({ index, plan, kind: 'month' });
      else if (cell.includes('annual') && (cell.includes('/mo') || cell.includes('per mo'))) fields.push({ index, plan, kind: 'year' });
    });
    if (!fields.length) continue;
    for (let row = i + 1; row < lines.length; row++) {
      if (!lines[row]!.includes('|')) break;
      if (/^\s*\|?\s*-+/.test(lines[row]!)) continue;
      const cells = lines[row]!.split('|').slice(1, -1).map((cell) => cell.trim());
      const bucket = cells[0]?.replace(/\s+/g, ' ') ?? '';
      if (!bucket || /^-+$/.test(bucket)) continue;
      const grouped = new Map<string, { monthly?: number; yearly?: number }>();
      for (const field of fields) {
        const dollars = cells[field.index]?.match(/\$(\d+(?:\.\d{2})?)/);
        if (!dollars) continue;
        const slot = grouped.get(field.plan) ?? {};
        if (field.kind === 'month') slot.monthly = Number(dollars[1]);
        else slot.yearly = Number(dollars[1]);
        grouped.set(field.plan, slot);
      }
      for (const [plan, slot] of grouped) keep(`${plan}, ${bucket}`, slot.monthly, slot.yearly);
    }
    return;
  }
}

/** "$29 /mo $39 /mo" beside a plan name. The higher figure is the monthly price. */
export function monthPairs(raw: string): { plan: string; amount: number; annual?: number }[] {
  const plain = raw.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const out: { plan: string; amount: number; annual?: number }[] = [];
  const seen = new Set<string>();
  const re = /\b([A-Z][A-Za-z0-9+]{1,24}(?:\s+[A-Z][A-Za-z0-9+]{1,24})?)\s+\$\s?(\d{1,4}(?:\.\d{2})?)\s*\/\s?mo(?:nth)?\b(?:\s*\$\s?(\d{1,4}(?:\.\d{2})?)\s*\/\s?mo(?:nth)?\b)?/g;
  for (const match of plain.matchAll(re)) {
    const plan = cleanPlan(match[1]!.trim());
    if (!plan) continue;
    const first = Number(match[2]);
    const second = match[3] ? Number(match[3]) : undefined;
    if (!Number.isFinite(first) || first <= 0) continue;
    const amount = second !== undefined && second > first ? second : first;
    const annual = second !== undefined && second !== first ? Math.min(first, second) : undefined;
    const key = plan.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ plan, amount, annual });
  }
  return out;
}

export function pageFromFee(product: string, url: string, html: string, checked: string): PricePage | undefined {
  const fee = annualFeeNear(html);
  if (fee === undefined) return undefined;
  return draft(product, 'annual fee', fee, 'year', url, html, checked);
}

export function pageFromPhone(maker: string, model: string, url: string, html: string, checked: string): PricePage | undefined {
  const amount = launchPrice(html, model);
  if (amount === undefined) return undefined;
  const product = model.replace(/\b\w/g, (letter) => letter.toUpperCase());
  return draft(maker, product, amount, 'once', url, html, checked);
}

const HUBSPOT_GROUPS = 'https://app.hubspot.com/api/chirp-frontend-global/v1/gateway/com.hubspot.buying.rpc.PublicProductRpc/getPublicProductGroups?hs_static_app=pricing-pages-ui-public-app';

async function hubspotOfficial(vendorUrl: string, checked: string): Promise<PricePage[]> {
  const res = await fetch(HUBSPOT_GROUPS, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json', 'user-agent': BROWSER_UA },
    body: JSON.stringify({ productGroup: 'SALES', currencyCode: 'USD', browserLocale: 'en-us' }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return [];
  const body = await res.json() as { data?: HubPayload };
  return hubspotPages(body.data ?? {}, vendorUrl, checked);
}

function plainPage(html: string): string {
  return html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
}

/** A short slice of the page that contains this dollar. Undefined when the page does not state it. */
export function quoteForAmount(plain: string, amount: number): string | undefined {
  const shown = moneyText(amount);
  const bare = shown.slice(1);
  const forms = [shown, bare];
  if (!bare.includes('.')) forms.push(`${bare}.00`, `$${bare}.00`);
  for (const form of forms) {
    const quote = quoteAround(plain, form);
    if (quote) return quote;
  }
  return undefined;
}

function withQuotes(pages: PricePage[], html: string): PricePage[] {
  const plain = plainPage(html);
  return pages.map((page) => {
    const quote = quoteForAmount(plain, page.amount);
    return quote ? { ...page, quote } : page;
  });
}

/** Read the vendor pricing page and return the rates it states, including an add-on the stored table missed. */
export async function vendorPagesNow(vendor: VendorPage): Promise<PricePage[]> {
  const checked = new Date().toISOString().slice(0, 10);
  let pages: PricePage[] = [];
  let html = '';
  try {
    html = await readHtml(vendor.url);
    pages = withQuotes(await pagesFromVendor(vendor, html, checked), html);
  } catch (err) {
    if (vendor.id !== 'hubspot') throw err;
  }
  if (vendor.id !== 'hubspot') return pages;
  const official = await hubspotOfficial(vendor.url, checked).catch(() => []);
  const seen = new Set(official.map((page) => page.slug));
  return [...official, ...pages.filter((page) => !seen.has(page.slug))];
}

/** Insert rows the vendor page just stated. Does not delete any other row. */
function packExtra(page: PricePage): string | null {
  if (!page.each && !page.extra?.length && !page.card && !page.quote) return null;
  return JSON.stringify({ each: page.each, lines: page.extra ?? [], ...(page.card ? { card: page.card } : {}), ...(page.quote ? { quote: page.quote } : {}) });
}

function unpackExtra(raw: unknown): { each?: string; extra?: string[]; card?: PricePage['card']; quote?: string } {
  if (typeof raw !== 'string' || !raw) return {};
  try {
    const parsed = JSON.parse(raw) as { each?: unknown; lines?: unknown; card?: unknown; quote?: unknown };
    const lines = Array.isArray(parsed.lines) ? parsed.lines.filter((line): line is string => typeof line === 'string' && line.length > 0) : [];
    const card = parsed.card && typeof parsed.card === 'object' ? parsed.card as PricePage['card'] : undefined;
    const quote = typeof parsed.quote === 'string' && parsed.quote.length > 0 ? parsed.quote : undefined;
    return { each: typeof parsed.each === 'string' ? parsed.each : undefined, extra: lines.length ? lines : undefined, card, quote };
  } catch {
    return {};
  }
}

export async function forgetPriceSlugs(env: Env, slugs: readonly string[]): Promise<void> {
  const db = d1(env);
  if (!db || !slugs.length || !(await ready(env))) return;
  for (const slug of slugs) {
    await db.prepare(`DELETE FROM price_pages WHERE slug = ?1`).bind(slug).run();
  }
}

export async function rememberPricePages(env: Env, pages: readonly PricePage[]): Promise<void> {
  const db = d1(env);
  if (!db || !(await ready(env))) return;
  for (const page of pages) {
    await db.prepare(
      `INSERT INTO price_pages (slug, product, plan, amount, period, vendor_url, checked, changed, extra)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)
       ON CONFLICT(slug) DO UPDATE SET
         product = excluded.product, plan = excluded.plan, amount = excluded.amount,
         period = excluded.period, vendor_url = excluded.vendor_url, checked = excluded.checked,
         changed = excluded.changed, extra = excluded.extra`,
    ).bind(page.slug, page.product, page.plan, page.amount, page.period, page.vendorUrl, page.checked, page.changed ?? null, packExtra(page)).run();
  }
}

async function readHtml(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: { 'user-agent': BROWSER_UA, accept: 'text/html,application/json', 'accept-language': 'en-US,en;q=0.9' },
    redirect: 'follow',
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(String(res.status));
  return (await res.text()).slice(0, 1_500_000);
}

async function ready(env: Env): Promise<boolean> {
  const db = d1(env);
  if (!db) return false;
  await db.prepare(DDL).bind().run();
  await db.prepare(LANDINGS).bind().run();
  await db.prepare(CRAWLERS).bind().run();
  await db.prepare(GONE).bind().run();
    try {
    await db.prepare(`ALTER TABLE price_pages ADD COLUMN changed TEXT`).bind().run();
  } catch {
    /* the column is already there */
  }
  try {
    await db.prepare(`ALTER TABLE price_pages ADD COLUMN extra TEXT`).bind().run();
  } catch {
    /* the column is already there */
  }
  return true;
}

export async function listPricePages(env: Env): Promise<PricePage[]> {
  const db = d1(env);
  if (!db) return [];
  try {
    return await readPricePages(db);
  } catch {
    if (!(await ready(env))) return [];
    try {
      return await readPricePages(db);
    } catch {
      return [];
    }
  }
}

type PriceRow = PricePage & { vendor_url: string; changed?: string | null; extra?: string | null };

function pageFromRow(row: PriceRow): PricePage {
  return {
    slug: row.slug,
    product: row.product,
    plan: row.plan,
    amount: Number(row.amount),
    period: row.period === 'year' || row.period === 'once' ? row.period : 'month',
    vendorUrl: row.vendor_url,
    checked: row.checked,
    changed: row.changed || undefined,
    ...unpackExtra(row.extra),
  };
}

async function readPricePages(db: NonNullable<ReturnType<typeof d1>>): Promise<PricePage[]> {
  const rows = await db.prepare(
    `SELECT slug, product, plan, amount, period, vendor_url, checked, changed, extra FROM price_pages ORDER BY product, plan LIMIT ?1`,
  ).bind(PRICE_CAP).all<PriceRow>();
  return (rows.results ?? []).map(pageFromRow);
}

/** Seat vendors past the shared cap. Wrike sorts after the 300-row list, so the seat page would otherwise 404. */
export async function listSeatPricePages(env: Env): Promise<PricePage[]> {
  const capped = await listPricePages(env);
  const products = new Set(capped.map((page) => page.product.toLowerCase()));
  const extra: PricePage[] = [];
  for (const vendor of seatVendors()) {
    if (products.has(vendor.product.toLowerCase())) continue;
    extra.push(...await listProductPages(env, vendor.product));
  }
  return extra.length ? [...capped, ...extra] : capped;
}

/** One product, including a row past the shared cap. beehiiv sorts after the capped list. */
export async function listProductPages(env: Env, product: string): Promise<PricePage[]> {
  const db = d1(env);
  if (!db || !product) return [];
  try {
    const rows = await db.prepare(
      `SELECT slug, product, plan, amount, period, vendor_url, checked, changed, extra FROM price_pages WHERE lower(product) = lower(?1) ORDER BY plan`,
    ).bind(product).all<PriceRow>();
    return (rows.results ?? []).map(pageFromRow);
  } catch {
    return [];
  }
}

export async function loadPricePage(env: Env, slug: string): Promise<PricePage | undefined> {
  const pages = await listPricePages(env);
  return pages.find((page) => page.slug === slug);
}

export async function isGonePrice(env: Env, slug: string): Promise<boolean> {
  const db = d1(env);
  if (!db || !slug) return false;
  try {
    await db.prepare(GONE).bind().run();
    const row = await db.prepare(`SELECT slug FROM price_gone WHERE slug = ?1`).bind(slug).first<{ slug: string }>();
    return !!row;
  } catch {
    return false;
  }
}

async function savePages(env: Env, pages: PricePage[]): Promise<void> {
  const db = d1(env);
  if (!db || !(await ready(env))) return;
  const kept = pages.slice(0, PRICE_CAP);
  const slugs = new Set(kept.map((page) => page.slug));
  for (const page of kept) {
    await db.prepare(
      `INSERT INTO price_pages (slug, product, plan, amount, period, vendor_url, checked, changed, extra)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)
       ON CONFLICT(slug) DO UPDATE SET
         product = excluded.product, plan = excluded.plan, amount = excluded.amount,
         period = excluded.period, vendor_url = excluded.vendor_url, checked = excluded.checked,
         changed = excluded.changed, extra = excluded.extra`,
    ).bind(page.slug, page.product, page.plan, page.amount, page.period, page.vendorUrl, page.checked, page.changed ?? null, packExtra(page)).run();
  }
  const existing = await listPricePages(env);
  for (const page of existing) {
    if (!slugs.has(page.slug)) {
      await db.prepare(`DELETE FROM price_pages WHERE slug = ?1`).bind(page.slug).run();
    }
  }
}

/** Re-read a few vendor pages. A failed fetch leaves the stored page in place. */
/** Re-read a few vendor pages. Keep a row when that dollar is still on the page. A failed fetch leaves it. */
export async function refreshPricePages(env: Env): Promise<number> {
  const db = d1(env);
  if (!db || !(await ready(env))) return 0;
  const listed = await db.prepare(
    `SELECT slug, amount, vendor_url FROM price_pages ORDER BY checked ASC LIMIT ?1`,
  ).bind(BATCH * 4).all<{ slug: string; amount: number; vendor_url: string }>();
  const rows = listed.results ?? [];
  const urls: string[] = [];
  for (const row of rows) {
    if (!urls.includes(row.vendor_url) && urls.length < BATCH) urls.push(row.vendor_url);
  }
  const checked = new Date().toISOString().slice(0, 10);
  let updated = 0;
  for (const url of urls) {
    let html = '';
    try {
      html = await readHtml(url);
    } catch {
      continue;
    }
    if (!/\$\s?\d/.test(html)) continue;
    for (const row of rows.filter((item) => item.vendor_url === url)) {
      if (row.slug.endsWith('-annual-fee')) {
        await db.prepare(`UPDATE price_pages SET checked = ?1 WHERE slug = ?2`).bind(checked, row.slug).run();
        updated += 1;
        continue;
      }
      if (isFeeAmount(html, Number(row.amount))) {
        await db.prepare(`DELETE FROM price_pages WHERE slug = ?1`).bind(row.slug).run();
        continue;
      }
      if (amountAppears(html, Number(row.amount))) {
        await db.prepare(`UPDATE price_pages SET checked = ?1 WHERE slug = ?2`).bind(checked, row.slug).run();
        updated += 1;
      } else {
        await db.prepare(`DELETE FROM price_pages WHERE slug = ?1`).bind(row.slug).run();
      }
    }
  }
  return updated;
}

function citationRefs(nodes: readonly CardNode[]): number[] {
  const refs: number[] = [];
  const walk = (value: unknown): void => {
    if (!value || typeof value !== 'object') return;
    if (Array.isArray(value)) {
      value.forEach(walk);
      return;
    }
    const row = value as { type?: unknown; refs?: unknown; source?: unknown };
    if (row.type === 'citations' && Array.isArray(row.refs)) {
      for (const ref of row.refs) if (typeof ref === 'number' && ref >= 1) refs.push(ref);
    }
    if (typeof row.source === 'number' && row.source >= 1) refs.push(row.source);
    for (const child of Object.values(row)) walk(child);
  };
  walk(nodes);
  return refs;
}

/** A published card's cited dollar and the page it cites. A range is not one price. */
export function citedOffer(card: AnswerCard, results: readonly { url?: string }[]): { product: string; figure: string; url: string } | undefined {
  const figure = citedFigure(card);
  if (!figure || !figure.includes('$')) return undefined;
  if (/\$\s?\d[\d,]*(?:\.\d+)?\s*[–—-]\s*\$?\s?\d/.test(figure)) return undefined;
  const url = citationRefs(card.body)
    .map((ref) => results[ref - 1]?.url)
    .find((item): item is string => typeof item === 'string' && /^https?:\/\//.test(item));
  if (!url) return undefined;
  const product = card.title.replace(/\s+/g, ' ').trim().slice(0, 72);
  if (product.length < 2) return undefined;
  return { product, figure, url };
}

/**
 * A published answer stays an answer. Its title is not a price-page slug, and the
 * question does not decide whether the dollar is monthly or annual.
 */
export function pageFromCited(product: string, figure: string, url: string, html: string, checked: string): PricePage | undefined {
  if (questionTitle(product) || /\bprice\b/i.test(product)) return undefined;
  const named = vendorsNamed(product);
  if (named.length && !named.some((vendor) => ownHost(url, vendor.hosts))) return undefined;
  const match = figure.match(/\$\s?(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?)/);
  if (!match?.[1] || !/^https?:\/\//i.test(url)) return undefined;
  const amount = Number(match[1].replace(/,/g, ''));
  const annual = /\bbilled annually\b|\bper year\b/i.test(html);
  const monthly = /\/\s?mo(?:nth)?\b|\bper month\b|\bbilled monthly\b/i.test(html);
  if (!monthly && !annual) return undefined;
  const period: PricePeriod = annual && !monthly ? 'year' : 'month';
  const plan = planLabel(product, annual && !monthly ? 'annual' : 'monthly', annual && !monthly);
  if (!plan || plan === 'monthly') return undefined;
  return draft(product, plan, amount, period, url, html, checked);
}

/** A stable id for a signed device cookie. The cookie itself is not stored. */
export async function landingSubject(cookie: string | null): Promise<string | undefined> {
  return deviceHash(cookie);
}

/** A public path key. /q stays /q so the question is not stored. */
export function landingPath(pathname: string): string | undefined {
  if (pathname === '/promos') return '/promos';
  if (pathname === '/deals') return '/deals';
  if (pathname === '/rules' || pathname === '/rules.md') return '/rules';
  if (pathname === '/api' || pathname.startsWith('/api/')) return '/api';
  if (pathname.startsWith('/price') && pathname !== '/price-check') return '/price';
  if (pathname === '/cards') return '/cards';
  if (pathname === '/seats' || pathname.startsWith('/seats/')) return '/seats';
  if (pathname === '/domains' || pathname === '/domains.md') return '/domains';
  if (pathname === '/postage' || pathname === '/postage.md') return '/postage';
  if (pathname === '/changes' || pathname.startsWith('/changes/')) return '/changes';
  if (pathname.startsWith('/q/')) return '/q';
  if (pathname === '/how') return '/how';
  if (pathname.startsWith('/how/')) return '/how/*';
  return undefined;
}

export async function notePriceLanding(env: Env, ref: string, subject: string, path?: string): Promise<void> {
  const db = d1(env);
  if (!db || !ref || !subject) return;
  const stored = path ? path.slice(0, 32) : null;
  try {
    await db.prepare(LANDINGS).bind().run();
    try {
      await db.prepare('ALTER TABLE price_landings ADD COLUMN path TEXT').run();
    } catch {
      /* the column is already there */
    }
    await db.prepare(
      `INSERT INTO price_landings (ref, subject, path) VALUES (?1, ?2, ?3) ON CONFLICT(ref, subject) DO NOTHING`,
    ).bind(ref.slice(0, 24), subject.slice(0, 80), stored).run();
  } catch {
    /* the page still renders */
  }
}

/** Human or crawler hits by path. The label is a referrer class or a bot name, never a question. */
export async function notePathHit(env: Env, path: string, kind: 'human' | 'crawler', label: string): Promise<void> {
  const db = d1(env);
  if (!db || !path || !label) return;
  try {
    await db.prepare(LANDING_PATHS).bind().run();
    await db.prepare(
      `INSERT INTO landing_paths (path, kind, label, hits) VALUES (?1, ?2, ?3, 1)
       ON CONFLICT(path, kind, label) DO UPDATE SET hits = hits + 1`,
    ).bind(path.slice(0, 32), kind, label.slice(0, 32)).run();
  } catch {
    /* a count is not worth failing the request */
  }
}

export async function noteCrawler(env: Env, bot: string): Promise<void> {
  const db = d1(env);
  if (!db || !bot) return;
  try {
    await db.prepare(CRAWLERS).bind().run();
    await db.prepare(
      `INSERT INTO crawler_counts (bot, hits) VALUES (?1, 1)
       ON CONFLICT(bot) DO UPDATE SET hits = hits + 1`,
    ).bind(bot.slice(0, 32)).run();
  } catch {
    /* a count is not worth failing the request */
  }
}

export async function crawlerTotal(env: Env): Promise<number> {
  const db = d1(env);
  if (!db) return 0;
  try {
    const row = await db.prepare(`SELECT COALESCE(SUM(hits), 0) AS n FROM crawler_counts`).bind().first<{ n: number }>();
    return Number(row?.n ?? 0);
  } catch {
    return 0;
  }
}

export async function landingTotal(env: Env): Promise<number> {
  const db = d1(env);
  if (!db) return 0;
  try {
    const row = await db.prepare(`SELECT COUNT(*) AS n FROM price_landings`).bind().first<{ n: number }>();
    return Number(row?.n ?? 0);
  } catch {
    return 0;
  }
}

/** Used by the seed script. Not on the search path. */
export async function collectPricePages(checked: string): Promise<PricePage[]> {
  const out: PricePage[] = [];
  const seen = new Set<string>();
  const keep = (page: PricePage | undefined) => {
    if (!page || seen.has(page.slug) || out.length >= PRICE_CAP) return;
    seen.add(page.slug);
    out.push(page);
  };
  const jobs: (() => Promise<void>)[] = [];
  for (const vendor of VENDOR_PAGES) {
    jobs.push(async () => {
      if (vendor.quote === false) return;
      try {
        const html = await readHtml(vendor.url);
        let mirror = '';
        if (!vendor.url.endsWith('.md')) {
          try { mirror = await readHtml(`${vendor.url}.md`); } catch { /* no markdown mirror */ }
        }
        let announced = '';
        if (vendor.announce && ownHost(vendor.announce, vendor.hosts)) {
          try { announced = await readHtml(vendor.announce); } catch { /* no announcement */ }
        }
        const changed = plansChangedOn(`${html}\n${mirror}\n${announced}`);
        for (const page of await pagesFromVendor(vendor, `${html}\n${mirror}`, checked)) {
          if (changed) page.changed = changed;
          const onPage = amountAppears(html, page.amount);
          const onMirror = Boolean(mirror) && amountAppears(mirror, page.amount);
          if (!onPage && onMirror && !vendor.url.endsWith('.md')) page.vendorUrl = `${vendor.url}.md`;
          if (!onPage && !onMirror) continue;
          if (!ownHost(page.vendorUrl, vendor.hosts)) continue;
          keep(page);
        }
      } catch {
        /* unverifiable */
      }
    });
  }
  for (const card of ISSUER_CARDS) {
    jobs.push(async () => {
      if (card.retired) return;
      try {
        const html = await readHtml(card.url);
        let agreement = '';
        if (card.disclosure?.toLowerCase().endsWith('.pdf')) {
          try {
            const res = await fetch(card.disclosure, { headers: { 'user-agent': BROWSER_UA, accept: 'application/pdf' }, redirect: 'follow', signal: AbortSignal.timeout(8000) });
            if (res.ok) agreement = await res.text();
          } catch {
            agreement = '';
          }
        }
        keep(pageFromCardFee(card, html, checked, agreement));
      } catch {
        /* unverifiable */
      }
    });
  }
  for (const phone of makerNewsPages()) {
    jobs.push(async () => {
      try {
        const html = await readHtml(phone.url);
        keep(pageFromPhone(phone.maker, phone.model, phone.url, html, checked));
      } catch {
        /* unverifiable */
      }
    });
  }
  const queue = jobs.slice();
  const workers = Array.from({ length: 6 }, async () => {
    while (queue.length) {
      const job = queue.shift();
      if (job) await job();
    }
  });
  await Promise.all(workers);
  return settlePrices(out).slice(0, PRICE_CAP);
}

/** Replace the live set. Slugs that leave the set answer 410. */
export async function replacePricePages(env: Env, pages: PricePage[]): Promise<string[]> {
  const db = d1(env);
  const kept = settlePrices(pages).slice(0, PRICE_CAP);
  const existing = await listPricePages(env);
  const next = new Set(kept.map((page) => page.slug));
  const gone = existing.map((page) => page.slug).filter((slug) => !next.has(slug));
  await savePages(env, kept);
  if (db && gone.length) {
    await db.prepare(GONE).bind().run();
    for (const slug of gone) {
      await db.prepare(`INSERT INTO price_gone (slug) VALUES (?1) ON CONFLICT(slug) DO NOTHING`).bind(slug).run();
    }
    for (const page of kept) {
      await db.prepare(`DELETE FROM price_gone WHERE slug = ?1`).bind(page.slug).run();
    }
  }
  return gone;
}
