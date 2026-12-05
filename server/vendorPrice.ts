import type { CardNode } from '../shared/card';
import type { SearchResponse, SearchResult } from '../shared/types';
import type { AskScope } from './budget';
import { statedRateLines } from './askedTerm';
import { BROWSER_UA, pageText } from './pages';
import { applyVendorHint, readPriceHintWithin } from './priceHint';
import {
  isVendorUrl,
  softwarePriceAsk,
  vendorHost,
  vendorsMentioned,
  vendorsNamed,
  type VendorPage,
} from './vendorCatalog';
import type { Env } from './util';

/**
 * A software price is read from the vendor's pricing page.
 * Comparison sites are left out of the price sources, and a plan is free only when that page says so.
 */

const PLAN_WORD = 'Business Standard|Business Plus|Business Starter|Professional|Enterprise|Standard|Premium|Starter|Unlimited|Team|Plus|Pro|Free';

export interface StatedPlan {
  plan: string;
  amount: number;
  /** "10 users" when the page says the plan is free for that many. */
  freeFor?: string;
  perUser: boolean;
}

function stripTags(value: string): string {
  return value
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;|&#39;|&quot;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function moneyIn(text: string): { raw: string; amount: number } | undefined {
  const match = text.match(/\$\s?(\d{1,5}(?:\.\d{1,2})?)/);
  if (!match) return undefined;
  const amount = Number(match[1]);
  return Number.isFinite(amount) ? { raw: `$${amount}`, amount } : undefined;
}

/** Plan lines a pricing page states, from its offers, headings, and plan names near a price. */
export function pricingExcerpt(raw: string): string {
  const lines: string[] = [];
  const push = (line: string) => {
    const clean = line.replace(/\s+/g, ' ').trim();
    if (clean && !lines.includes(clean)) lines.push(clean);
  };
  for (const match of raw.matchAll(/"title"\s*:\s*"(Monthly|Annual|Quarterly|Pro|Team|Free|Standard)"[\s\S]{0,500}?"price"\s*:\s*"?(\d+(?:\.\d+)?)/g)) {
    push(`${match[1]} — $${Number(match[2])}`);
  }
  for (const block of raw.match(/"@type"\s*:\s*"Offer"[\s\S]{0,800}/g) ?? []) {
    const name = block.match(/"name"\s*:\s*"([^"]+)"/)?.[1];
    if (!name) continue;
    const desc = block.match(/"description"\s*:\s*"([^"]+)"/)?.[1]?.replace(/\\u0026/g, '&');
    const price = block.match(/"price"\s*:\s*"?(\d+(?:\.\d+)?)"?/)?.[1]
      ?? block.match(/"priceSpecification"[\s\S]{0,240}"price"\s*:\s*"?(\d+(?:\.\d+)?)"?/)?.[1];
    const money = price !== undefined ? `$${Number(price)}` : '';
    push([name, money, desc].filter(Boolean).join(' — '));
  }
  const heading = /<h[1-4][^>]*>([\s\S]*?)<\/h[1-4]>([\s\S]{0,700})/gi;
  for (const match of raw.matchAll(heading)) {
    const title = stripTags(match[1] ?? '');
    if (!new RegExp(`\\b(?:${PLAN_WORD})\\b`, 'i').test(title)) continue;
    const after = stripTags(match[2] ?? '');
    const money = moneyIn(after);
    const freeFor = after.match(/free(?:\s+\w+){0,3}\s+for\s+(?:up to\s+)?\d[\d,]*\s+users?/i)?.[0];
    const per = /per\s+(?:user|seat|editor|member)/i.test(after) ? 'per user / month' : '';
    if (money || freeFor) push([title, money?.raw, freeFor, per].filter(Boolean).join(' — '));
  }
  const plain = stripTags(raw);
  for (const name of PLAN_WORD.split('|')) {
    const re = new RegExp(`\\b${name}\\b`, 'ig');
    for (const match of plain.matchAll(re)) {
      const at = match.index ?? 0;
      const slice = plain.slice(at, at + name.length + 260);
      const money = moneyIn(slice);
      const freeFor = slice.match(/free(?:\s+\w+){0,3}\s+for\s+(?:up to\s+)?\d[\d,]*\s+users?/i)?.[0];
      if (!money && !freeFor) continue;
      const per = /per\s+(?:user|seat|editor|member)/i.test(slice) ? 'per user / month' : '';
      push([name, money?.raw, freeFor, per].filter(Boolean).join(' — '));
      break;
    }
  }
  return lines.join('\n').slice(0, 4000);
}

export function plansIn(excerpt: string): StatedPlan[] {
  const out: StatedPlan[] = [];
  const seen = new Set<string>();
  for (const line of excerpt.split('\n')) {
    const name = line.match(new RegExp(`\\b(${PLAN_WORD})\\b`, 'i'))?.[1];
    const money = moneyIn(line);
    if (!name || !money) continue;
    const key = `${name.toLowerCase()}|${money.amount}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const users = line.match(/\b(\d[\d,]*)\s+users?\b/i)?.[1]?.replace(/,/g, '');
    out.push({
      plan: name,
      amount: money.amount,
      freeFor: money.amount === 0 && users ? `${users} users` : undefined,
      perUser: /per\s+(?:user|seat|editor|member)/i.test(line) || money.amount === 0,
    });
  }
  return out;
}

function hasDollar(text: string): boolean {
  return /\$\s?\d/.test(text);
}

async function readJina(url: string): Promise<string> {
  const res = await fetch(`https://r.jina.ai/${url}`, {
    headers: { 'User-Agent': BROWSER_UA, Accept: 'text/plain' },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(String(res.status));
  return res.text();
}

async function readHtml(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: { 'User-Agent': BROWSER_UA, Accept: 'text/html' },
    redirect: 'follow',
    signal: AbortSignal.timeout(3500),
  });
  if (!res.ok) throw new Error(String(res.status));
  return res.text();
}

async function readVendor(vendor: VendorPage, env: Env, scope: AskScope): Promise<SearchResult | undefined> {
  let raw = '';
  let excerpt = '';
  try {
    raw = await readHtml(vendor.url);
    excerpt = pricingExcerpt(raw);
  } catch {
    excerpt = '';
  }
  if (!hasDollar(excerpt)) {
    try {
      const text = await pageText(vendor.url, env, 4000, 14000, undefined, scope, undefined);
      const again = pricingExcerpt(text);
      if (hasDollar(again)) excerpt = again;
    } catch {
      excerpt = excerpt;
    }
  }
  if (!hasDollar(excerpt)) {
    try {
      const again = pricingExcerpt(await readJina(vendor.url));
      if (hasDollar(again) || again.length > excerpt.length) excerpt = again;
    } catch {
      excerpt = excerpt;
    }
  }
  const stated = await statedRateLines(vendor.id, raw);
  if (stated) excerpt = `${stated}\n${excerpt}`.trim();
  if (!excerpt.trim()) return undefined;
  return vendorRow(vendor, excerpt);
}

/** The curated pricing page, with no web search. Empty when the page has no readable price text. */
export async function vendorDirect(query: string): Promise<SearchResponse | undefined> {
  if (!softwarePriceAsk(query)) return undefined;
  const vendors = vendorsNamed(query);
  if (!vendors.length) return undefined;
  const started = Date.now();
  const rows = (await Promise.all(vendors.map(async (vendor) => {
    try {
      const hintPromise = readPriceHintWithin(vendor.id);
      const raw = await readHtml(vendor.url);
      const excerpt = pricingExcerpt(raw);
      const stated = await statedRateLines(vendor.id, raw);
      const hint = await hintPromise;
      const confirmed = applyVendorHint(stated, raw, hint);
      if (confirmed) return vendorRow(vendor, confirmed);
      if (stated) return vendorRow(vendor, stated);
      if (!excerpt.trim()) return undefined;
      return vendorRow(vendor, excerpt);
    } catch {
      return undefined;
    }
  }))).filter((row): row is SearchResult => !!row);
  if (!rows.length) return undefined;
  return {
    query,
    freshness: 'any',
    results: rows,
    images: [],
    discussions: [],
    engines: [{ name: 'vendor', ok: true, count: rows.length, ms: Date.now() - started }],
  };
}

function vendorRow(vendor: VendorPage, excerpt: string): SearchResult {
  return {
    title: `${vendor.names[0]} pricing`,
    url: vendor.url,
    snippet: excerpt.slice(0, 320),
    content: excerpt,
    domain: vendorHost(vendor.url),
    engines: ['vendor'],
  };
}

function priceRow(row: SearchResult): boolean {
  return /pric|plan|\$\s?\d|\bvs\.?\b|\bversus\b|alternative|cheapest|how much/i.test(`${row.title} ${row.url} ${row.snippet ?? ''}`);
}

/** Fetch the mapped pricing pages and drop third-party price rows. */
export async function attachVendorSources(query: string, results: SearchResponse, env: Env, scope: AskScope): Promise<SearchResponse> {
  if (!softwarePriceAsk(query)) return results;
  const named = vendorsNamed(query);
  const vendors = named.length ? named : vendorsMentioned(results.results);
  if (!vendors.length) return results;
  const fetched = (await Promise.all(vendors.map((vendor) => readVendor(vendor, env, scope).catch(() => undefined)))).filter((row): row is SearchResult => !!row);
  const pages = fetched.filter((row, index) => fetched.findIndex((item) => item.url === row.url) === index);
  if (!pages.length) return results;
  const have = new Set(pages.map((row) => row.url));
  const kept = results.results.filter((row) => !have.has(row.url) && (isVendorUrl(row.url, vendors) || !priceRow(row)));
  console.log(JSON.stringify({ zo: 'vendor-pages', products: vendors.map((vendor) => vendor.id), pages: pages.length, dropped: results.results.length - kept.length }));
  return { ...results, results: [...pages, ...kept] };
}

function sourceOf(results: readonly SearchResult[], vendor: VendorPage): number | undefined {
  const index = results.findIndex((row) => row.url === vendor.url || isVendorUrl(row.url, [vendor]));
  return index >= 0 ? index + 1 : undefined;
}

function plansFor(results: readonly SearchResult[], vendor: VendorPage): StatedPlan[] {
  const row = results.find((item) => item.url === vendor.url || isVendorUrl(item.url, [vendor]));
  return row ? plansIn(`${row.snippet ?? ''}\n${row.content ?? ''}`) : [];
}

function askedPlan(query: string, vendor: VendorPage): string | undefined {
  const name = [...vendor.names].sort((a, b) => b.length - a.length)[0] ?? vendor.names[0];
  const at = query.toLowerCase().indexOf(name.toLowerCase());
  if (at < 0) return undefined;
  const window = query.slice(Math.max(0, at - 20), at + name.length + 48);
  return window.match(new RegExp(`\\b(${PLAN_WORD})\\b`, 'i'))?.[1];
}

function moneyText(amount: number): string {
  return Number.isInteger(amount) ? `$${amount}` : `$${amount.toFixed(2)}`;
}

function sameAmount(amount: number, text: string): boolean {
  return text.includes(moneyText(amount)) || text.includes(String(amount));
}

/** The plan a sentence calls free, when it names one. */
function claimedFree(text: string): string | undefined {
  const named = text.match(new RegExp(`\\b(${PLAN_WORD})\\b(?:\\s+plan)?\\s+(?:is\\s+)?free\\b`, 'i'));
  if (named && !/^free$/i.test(named[1]!)) return named[1];
  return undefined;
}

function vendorOf(text: string, vendors: readonly VendorPage[]): VendorPage | undefined {
  return vendorsNamed(text).find((vendor) => vendors.includes(vendor));
}

function activeVendors(query: string, results: readonly SearchResult[]): VendorPage[] {
  const named = vendorsNamed(query);
  if (named.length) return named;
  return vendorsMentioned(results.map((row) => ({ title: row.title, snippet: `${row.snippet ?? ''} ${row.content ?? ''}` })));
}

function retile(
  node: Extract<CardNode, { type: 'tile' }>,
  query: string,
  results: readonly SearchResult[],
  vendors: readonly VendorPage[],
): Extract<CardNode, { type: 'tile' }> {
  const spoken = `${node.label} ${node.value ?? ''} ${node.sub ?? ''}`;
  const priced = /\$\s?\d|\bfree\b/i.test(spoken);
  let vendor = vendorOf(spoken, vendors) ?? (vendors.length === 1 ? vendors[0] : undefined);
  const current = node.source ? results[node.source - 1] : undefined;
  const thirdParty = !current || !isVendorUrl(current.url, vendors);
  if (!vendor && priced && thirdParty) {
    const amount = moneyIn(spoken)?.amount;
    vendor = amount === undefined
      ? undefined
      : vendors.find((item) => plansFor(results, item).some((plan) => plan.amount === amount));
    if (!vendor) return { ...node, value: 'Unverified', sub: undefined, source: undefined };
  }
  if (!vendor) return node;
  const source = sourceOf(results, vendor);
  const plans = plansFor(results, vendor);
  const wanted = askedPlan(`${node.label} ${node.sub ?? ''}`, { ...vendor, names: [node.label, ...vendor.names] })
    ?? askedPlan(query, vendor);
  const named = wanted ? plans.find((plan) => plan.plan.toLowerCase() === wanted.toLowerCase()) : undefined;
  const paid = named && named.amount > 0
    ? named
    : plans.find((plan) => plan.amount > 0 && /standard|pro|team|business|plus|premium|starter|professional/i.test(plan.plan));
  const free = plans.find((plan) => plan.amount === 0 && plan.freeFor);
  const wrongFree = claimedFree(spoken);
  if (wrongFree && free && wrongFree.toLowerCase() !== 'free') {
    return {
      ...node,
      label: `${vendor.names[0]} ${free.plan}`,
      value: '$0',
      sub: `Free for ${free.freeFor}`,
      source,
    };
  }
  if (named) {
    return {
      ...node,
      label: node.label,
      value: moneyText(named.amount),
      sub: named.amount === 0 && named.freeFor ? `Free for ${named.freeFor}` : named.perUser ? 'per user / month' : node.sub,
      source,
    };
  }
  if (/\$\s?\d/.test(spoken) && paid && !plans.some((plan) => sameAmount(plan.amount, spoken))) {
    return { ...node, value: moneyText(paid.amount), sub: paid.perUser ? `${paid.plan} · per user / month` : paid.plan, source };
  }
  if (/\$\s?\d|\bfree\b/i.test(spoken) && source) {
    const body = results[source - 1]?.content ?? '';
    const stated = moneyIn(spoken)?.amount;
    if (stated !== undefined && body && !sameAmount(stated, body)) {
      const lead = moneyIn(body);
      if (lead && lead.amount > 0) return { ...node, value: lead.raw, sub: node.sub, source };
    }
    return { ...node, source };
  }
  return node;
}

function walk(node: CardNode, query: string, results: readonly SearchResult[], vendors: readonly VendorPage[]): CardNode {
  if (node.type === 'tile') return retile(node, query, results, vendors);
  if (node.type === 'pricing') {
    const plans = node.plans.map((plan) => {
      const vendor = vendorOf(`${plan.name} ${plan.note ?? ''}`, vendors);
      const at = vendor ? sourceOf(results, vendor) : undefined;
      const source = at ? results[at - 1] : undefined;
      if (!vendor || !source) return plan;
      return {
        ...plan,
        prices: plan.prices.map((price) => ({ ...price, sourceUrl: source.url })),
      };
    });
    return { ...node, plans };
  }
  if (node.type === 'text' || node.type === 'hero') {
    const field = node.type === 'text' ? node.text : node.value;
    const vendor = vendorOf(field, vendors);
    const free = vendor ? plansFor(results, vendor).find((plan) => plan.amount === 0 && plan.freeFor) : undefined;
    const wrong = claimedFree(field);
    if (vendor && free && wrong && wrong.toLowerCase() !== free.plan.toLowerCase()) {
      const paid = plansFor(results, vendor).find((plan) => plan.plan.toLowerCase() === wrong.toLowerCase() && plan.amount > 0);
      const next = `${free.plan} is free for ${free.freeFor}.${paid ? ` ${wrong} is ${moneyText(paid.amount)} per user.` : ''}`;
      return node.type === 'text' ? { ...node, text: next } : { ...node, value: next };
    }
    return node;
  }
  if (node.type === 'stack' || node.type === 'grid' || node.type === 'section' || node.type === 'scroller') {
    return { ...node, children: node.children.map((child) => walk(child, query, results, vendors)) };
  }
  if (node.type === 'tabs') {
    return { ...node, tabs: node.tabs.map((tab) => ({ ...tab, children: tab.children.map((child) => walk(child, query, results, vendors)) })) };
  }
  return node;
}

/** Point every price on this component at the vendor page, and keep a paid plan from being called free. */
export function citeVendorNode(query: string, results: readonly SearchResult[], node: CardNode): CardNode {
  if (!softwarePriceAsk(query)) return node;
  const vendors = activeVendors(query, results);
  if (!vendors.length || !results.some((row) => isVendorUrl(row.url, vendors))) return node;
  return walk(node, query, results, vendors);
}

function cardText(nodes: ReadonlyMap<number, CardNode>): string {
  return [...nodes.values()].map((node) => JSON.stringify(node)).join('\n');
}

/**
 * When a vendor page says a plan is free for N users, the card says that.
 * A priced plan from the same page is shown with its price.
 */
export function vendorPlanPatches(
  query: string,
  results: readonly SearchResult[],
  nodes: ReadonlyMap<number, CardNode>,
): { index: number; node: CardNode }[] {
  if (!softwarePriceAsk(query)) return [];
  const vendors = vendorsNamed(query);
  if (!vendors.length) return [];
  const text = cardText(nodes);
  const tiles: CardNode[] = [];
  for (const vendor of vendors) {
    const plans = plansFor(results, vendor);
    const source = sourceOf(results, vendor);
    if (!source) continue;
    const free = plans.find((plan) => plan.amount === 0 && plan.freeFor);
    if (free) {
      const limit = free.freeFor?.match(/\d+/)?.[0];
      const saysFree = new RegExp(`\\b${free.plan}\\b`, 'i').test(text) && /\bfree\b/i.test(text) && (!limit || text.includes(limit));
      const wrong = claimedFree(text);
      if (!saysFree || (wrong && wrong.toLowerCase() !== free.plan.toLowerCase())) {
        tiles.push({ type: 'tile', label: `${vendor.names[0]} ${free.plan}`, value: '$0', sub: `Free for ${free.freeFor}`, source });
      }
    }
    const wanted = askedPlan(query, vendor);
    const paid = wanted
      ? plans.filter((plan) => plan.plan.toLowerCase() === wanted.toLowerCase() && plan.amount > 0)
      : plans.filter((plan) => plan.amount > 0 && /standard|pro|team|business|professional/i.test(plan.plan));
    const shown = paid.some((plan) => new RegExp(`\\b${plan.plan}\\b`, 'i').test(text) && sameAmount(plan.amount, text) && !new RegExp(`\\b${plan.plan}\\b(?:\\s+plan)?\\s+(?:is\\s+)?free\\b`, 'i').test(text));
    const lead = paid[0];
    if (lead && !shown) {
      tiles.push({
        type: 'tile',
        label: `${vendor.names[0]} ${lead.plan}`,
        value: moneyText(lead.amount),
        sub: lead.perUser ? 'per user / month' : undefined,
        source,
      });
    }
  }
  if (!tiles.length) return [];
  const grid = [...nodes.entries()].find(([, node]) => node.type === 'grid');
  if (grid && grid[1].type === 'grid') {
    return [{ index: grid[0], node: { ...grid[1], children: [...grid[1].children, ...tiles] } }];
  }
  const at = Math.max(-1, ...nodes.keys()) + 1;
  return [{ index: at, node: tiles.length === 1 ? tiles[0]! : { type: 'grid', cols: 2, gap: 'md', children: tiles } }];
}
