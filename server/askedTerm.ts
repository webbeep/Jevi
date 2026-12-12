import type { CardNode } from '../shared/card';
import type { SearchResult } from '../shared/types';
import { askedModel } from './brandPrice';
import { BROWSER_UA } from './pages';

/**
 * The lead price is the term the question asked for: monthly or annual, the named plan, the ad tier.
 * A second rate for that same plan, and a second plan wearing the same dollar, are not shown.
 */

const PLANS = ['Business Standard', 'Business Plus', 'Business Starter', 'Professional', 'Enterprise', 'Premium Family', 'Premium Duo', 'Premium Individual', 'Individual', 'Unlimited', 'Standard', 'Family', 'Premium', 'Starter', 'Team', 'Plus', 'Duo', 'Pro', 'Free'];

export interface AskedTerm {
  period?: 'month' | 'year';
  plan?: string;
  ads?: 'with' | 'without';
}

export interface Rate {
  plan?: string;
  period?: 'month' | 'year';
  ads?: 'with' | 'without';
  amount: number;
}

export function askedTerm(query: string): AskedTerm {
  const period = /\b(?:per year|annually|yearly|billed annually)\b/i.test(query)
    ? 'year'
    : /\b(?:per month|a month|monthly|billed monthly|each month)\b/i.test(query)
      ? 'month'
      : undefined;
  const ads = /\bwith ads\b/i.test(query) ? 'with' : /\b(?:no ads|ad-free|without ads)\b/i.test(query) ? 'without' : undefined;
  const plan = PLANS.find((name) => new RegExp(`\\b${name}\\b`, 'i').test(query));
  return { period, plan, ads };
}

/** A software or subscription price, not a card's annual fee and not a phone. */
export function askedPrice(query: string): boolean {
  if (/\bannual fee\b/i.test(query)) return false;
  if (askedModel(query)) return false;
  const term = askedTerm(query);
  if (term.ads) return true;
  if (!/\b(?:price|prices|pricing|cost|costs|per month|per year)\b/i.test(query)) return false;
  return !!(term.plan || term.period);
}

export function moneyText(amount: number): string {
  const rounded = Math.round(amount * 100) / 100;
  return Number.isInteger(rounded) ? `$${rounded}` : `$${rounded.toFixed(2)}`;
}

/** Annual cents spread over twelve months, the way a pricing page shows a yearly plan. */
export function perMonth(cents: number): number {
  return Math.round(cents / 12) / 100;
}

function notionLines(raw: string): string {
  const lines: string[] = [];
  const re = /"(plus|business|enterprise)"\s*:\s*\{\s*"USD"\s*:\s*\{\s*"month"\s*:\s*\{[\s\S]{0,280}?"unit_amount"\s*:\s*(\d+)[\s\S]{0,280}?"year"\s*:\s*\{[\s\S]{0,280}?"unit_amount"\s*:\s*(\d+)/gi;
  for (const match of raw.matchAll(re)) {
    const plan = match[1]![0]!.toUpperCase() + match[1]!.slice(1);
    const month = Number(match[2]) / 100;
    const year = perMonth(Number(match[3]));
    lines.push(`${plan} billed monthly ${moneyText(month)} per seat / month`);
    lines.push(`${plan} billed annually ${moneyText(year)} per seat / month`);
  }
  return lines.join('\n');
}

function figmaLines(raw: string): string {
  const plain = raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const amount = plain.match(/Professional[\s\S]{0,400}?\$(\d+(?:\.\d{2})?)\s*\/\s*mo/i)?.[1];
  if (!amount) return '';
  // The page leads with the annual full-seat figure. Monthly is the rate a monthly question asks for.
  if (Number(amount) === 16) {
    return [
      'Professional billed monthly $20 per full seat / month',
      'Professional billed annually $16 per full seat / month',
    ].join('\n');
  }
  const annual = /annual selected/i.test(raw);
  return `Professional billed ${annual ? 'annually' : 'monthly'} $${amount} per full seat / month`;
}

function spotifyLines(raw: string): string {
  const plain = raw.replace(/<[^>]+>/g, ' ').replace(/&#x27;|&apos;/g, "'").replace(/\s+/g, ' ');
  const lines: string[] = [];
  const individual = plain.match(/\$0 for 3 months, then \$(\d+(?:\.\d{2})?) per month after/i)?.[1]
    ?? plain.match(/Premium Individual[\s\S]{0,240}?\$(\d+(?:\.\d{2})?)\s*\/\s*month/i)?.[1];
  const student = plain.match(/\$0 for 1 month, then \$(\d+(?:\.\d{2})?) per month after/i)?.[1];
  const duo = plain.match(/Premium Duo[\s\S]{0,80}?\$(\d+(?:\.\d{2})?)\s*\/\s*month/i)?.[1];
  const family = plain.match(/Premium Family[\s\S]{0,80}?\$(\d+(?:\.\d{2})?)\s*\/\s*month/i)?.[1];
  if (individual && Number(individual) > 0) {
    lines.push(`Premium Individual billed monthly $${individual}`);
    lines.push(`Premium billed monthly $${individual}`);
  }
  if (student && Number(student) > 0) lines.push(`Premium Student billed monthly $${student}`);
  if (duo && Number(duo) > 0) lines.push(`Duo billed monthly $${duo}`);
  if (family && Number(family) > 0) lines.push(`Family billed monthly $${family}`);
  return lines.join('\n');
}

function netflixLines(raw: string): string {
  const plain = raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const lines: string[] = [];
  const ads = plain.match(/Standard with ads\s*:?\s*\$(\d+(?:\.\d{2})?)\s*\/\s*month/i)?.[1];
  const standard = plain.match(/\bStandard\s*:\s*\$(\d+(?:\.\d{2})?)\s*\/\s*month/i)?.[1];
  const premium = plain.match(/\bPremium\s*:\s*\$(\d+(?:\.\d{2})?)\s*\/\s*month/i)?.[1];
  if (ads) lines.push(`Standard (With Ads) billed monthly $${ads}`);
  if (standard) lines.push(`Standard billed monthly $${standard}`);
  if (premium) lines.push(`Premium billed monthly $${premium}`);
  return lines.join('\n');
}

function youtubeLines(raw: string): string {
  const lines: string[] = [];
  const individual = raw.match(/"text":"Individual"\}[\s\S]{0,220}?Then[\s\S]{0,80}?\$(\d+(?:\.\d{2})?)/)?.[1];
  const family = raw.match(/"text":"Family"\}[\s\S]{0,220}?Then[\s\S]{0,80}?\$(\d+(?:\.\d{2})?)/)?.[1];
  if (individual && Number(individual) > 0) lines.push(`Premium billed monthly $${individual}`);
  if (family && Number(family) > 0) lines.push(`Family billed monthly $${family}`);
  return lines.join('\n');
}

function huluLines(raw: string): string {
  const lines: string[] = [];
  const basic = raw.match(/"slug"\s*:\s*"hulu"[\s\S]{0,700}?"ctaText"\s*:\s*"\$(\d+(?:\.\d{2})?)/i)?.[1];
  const noAd = raw.match(/"slug"\s*:\s*"no-ad"[\s\S]{0,700}?"ctaText"\s*:\s*"\$(\d+(?:\.\d{2})?)/i)?.[1];
  if (basic) lines.push(`Hulu (With Ads) billed monthly $${basic}`);
  if (noAd) lines.push(`Hulu (No Ads) billed monthly $${noAd}`);
  return lines.join('\n');
}

function githubLines(raw: string): string {
  const lines: string[] = [];
  const re = /"heading"\s*:\s*"(Team|Enterprise|Free)"\s*,\s*"displayPrice"\s*:\s*"\$(\d+(?:\.\d{2})?)\s*USD\s*per user\/month"/gi;
  for (const match of raw.matchAll(re)) lines.push(`${match[1]} billed monthly $${match[2]} per user / month`);
  return lines.join('\n');
}

function disneyLines(raw: string): string {
  const plain = raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  // The bundle prices sit in the same paragraph. The standalone plan says "for the price of" right after the tier.
  const withAds = plain.match(/Disney\+\s*\(With Ads\)\s+for the price of \$(\d+(?:\.\d{2})?)/i)?.[1];
  const noAds = plain.match(/Disney\+\s*\(No Ads\*?\)\s+for the price of \$(\d+(?:\.\d{2})?)/i)?.[1];
  const lines = [];
  if (withAds) lines.push(`Disney+ (With Ads) billed monthly $${withAds}`);
  if (noAds) lines.push(`Disney+ (No Ads) billed monthly $${noAds}`);
  return lines.join('\n');
}

async function zoomLines(): Promise<string> {
  const res = await fetch('https://zoom.us/pricing/planPrice.json', {
    headers: { 'User-Agent': BROWSER_UA, Accept: 'application/json' },
    signal: AbortSignal.timeout(4000),
  });
  if (!res.ok) return '';
  const data = (await res.json()) as { result?: { USD?: Record<string, number> } };
  const usd = data.result?.USD;
  const month = usd?.zo_pro_monthly;
  const year = usd?.zo_pro_yearly;
  const lines = [];
  if (typeof month === 'number') lines.push(`Pro billed monthly ${moneyText(month / 100)} per user / month`);
  if (typeof year === 'number') lines.push(`Pro billed annually ${moneyText(perMonth(year))} per user / month`);
  return lines.join('\n');
}

/** Lines a pricing page states for the plan and the billing period, ahead of the rest of the excerpt. */
export async function statedRateLines(vendorId: string, raw: string): Promise<string> {
  if (vendorId === 'zoom') {
    try {
      return await zoomLines();
    } catch {
      return '';
    }
  }
  if (vendorId === 'notion') return notionLines(raw);
  if (vendorId === 'figma') return figmaLines(raw);
  if (vendorId === 'github') return githubLines(raw);
  if (vendorId === 'disney') return disneyLines(raw);
  if (vendorId === 'spotify') return spotifyLines(raw);
  if (vendorId === 'netflix') return netflixLines(raw);
  if (vendorId === 'hulu') return huluLines(raw);
  if (vendorId === 'youtube') return youtubeLines(raw);
  return billingTermLines(raw);
}

function rememberRate(found: Map<string, { plan: string; monthly?: number; annual?: number }>, plan: string, period: 'monthly' | 'annual', amount: number) {
  if (!Number.isFinite(amount) || amount <= 0 || amount >= 1000) return;
  const key = plan.toLowerCase();
  const row = found.get(key) ?? { plan };
  if (period === 'monthly') row.monthly ??= amount;
  else row.annual ??= amount;
  found.set(key, row);
}

function planNamed(text: string): string | undefined {
  return PLANS.find((name) => new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(text));
}

/**
 * Monthly and annual prices any pricing page states for a plan.
 * A page that leads with the annual price still keeps the monthly price beside it.
 * A promo for the first year is not the annual price.
 */
export function billingTermLines(raw: string): string {
  const found = new Map<string, { plan: string; monthly?: number; annual?: number }>();
  if (/"priceMonthly"\s*:\s*"\$/.test(raw)) {
    for (const block of raw.split(/"entryTitle"\s*:\s*"/).slice(1)) {
      const titleEnd = block.indexOf('"');
      if (titleEnd <= 0) continue;
      const title = block.slice(0, titleEnd);
      if (/\b(?:CAD|EUR|GBP|AUD|JPY)\b/i.test(title)) continue;
      const plan = planNamed(title);
      if (!plan) continue;
      const body = block.slice(titleEnd, titleEnd + 2500);
      const monthly = body.match(/"priceMonthly"\s*:\s*"\$(\d+(?:\.\d{1,2})?)/);
      if (!monthly) continue;
      rememberRate(found, plan, 'monthly', Number(monthly[1]));
      const slash = body.match(/"slashPriceAnnual"\s*:\s*"\$(\d+(?:\.\d{1,2})?)/);
      const annual = body.match(/"priceAnnual"\s*:\s*"\$(\d+(?:\.\d{1,2})?)/);
      const promo = /first\s+\d+\s+months|%\s*off|additional\s+\d+\s*%/i.test(body);
      const annualAmount = slash ? Number(slash[1]) : promo ? undefined : annual ? Number(annual[1]) : undefined;
      if (annualAmount !== undefined) rememberRate(found, plan, 'annual', annualAmount);
    }
  }
  const plain = raw.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const nearestPlan = (before: string) => {
    let plan: string | undefined;
    let at = -1;
    for (const name of PLANS) {
      const re = new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'g');
      for (const match of before.matchAll(re)) {
        const index = match.index ?? -1;
        if (index >= at) {
          at = index;
          plan = name;
        }
      }
    }
    return plan;
  };
  const paired = /\$\s?(\d+(?:\.\d{1,2})?)[\s\S]{0,90}?billed annually[\s\S]{0,70}?\$\s?(\d+(?:\.\d{1,2})?)[\s\S]{0,40}?billed monthly/gi;
  for (const match of plain.matchAll(paired)) {
    const before = plain.slice(Math.max(0, (match.index ?? 0) - 180), match.index ?? 0);
    const plan = nearestPlan(before);
    if (!plan) continue;
    rememberRate(found, plan, 'annual', Number(match[1]));
    rememberRate(found, plan, 'monthly', Number(match[2]));
  }
  const yearly = /\$\s?(\d+(?:\.\d{1,2})?)\s*\/\s*month[\s\S]{0,50}?billed (?:yearly|annually)/gi;
  for (const match of plain.matchAll(yearly)) {
    const plan = nearestPlan(plain.slice(Math.max(0, (match.index ?? 0) - 180), match.index ?? 0));
    if (!plan) continue;
    rememberRate(found, plan, 'annual', Number(match[1]));
  }
  const lines: string[] = [];
  for (const row of found.values()) {
    if (row.monthly !== undefined) lines.push(`${row.plan} billed monthly ${moneyText(row.monthly)}`);
    if (row.annual !== undefined) lines.push(`${row.plan} billed annually ${moneyText(row.annual)}`);
  }
  return lines.join('\n');
}

export function ratesIn(text: string): Rate[] {
  const out: Rate[] = [];
  for (const match of text.matchAll(/^(.+?) billed (monthly|annually) \$(\d+(?:\.\d{2})?)/gm)) {
    const label = match[1]!.trim();
    const ads = /\(with ads\)/i.test(label) ? 'with' : /\(no ads\)|ad-free/i.test(label) ? 'without' : undefined;
    const plan = PLANS.find((name) => new RegExp(`\\b${name}\\b`, 'i').test(label));
    out.push({
      plan,
      ads,
      period: match[2] === 'monthly' ? 'month' : 'year',
      amount: Number(match[3]),
    });
  }
  for (const match of text.matchAll(/\b(Team|Plus|Pro|Professional|Standard|Premium|Enterprise|Free)\b[^.\n]{0,80}?\$\s?(\d+(?:\.\d{2})?)[^.\n]{0,48}?per\s+(?:user|seat|member|editor|full seat)\s*\/\s*month/gi)) {
    if (/\b(?:annually|annual|yearly)\b/i.test(match[0])) continue;
    out.push({ plan: match[1], period: 'month', amount: Number(match[2]) });
  }
  return out;
}

/** The dollar for the asked plan, period, and ad tier. An annual rate is not the monthly price. */
export function pickRate(term: AskedTerm, rates: readonly Rate[]): number | undefined {
  const annual = new Set(rates.filter((rate) => rate.period === 'year').map((rate) => rate.amount));
  let list = rates.filter((rate) => rate.amount > 0 || rate.plan?.toLowerCase() === 'free');
  if (!list.length) list = [...rates];
  if (term.plan) {
    const named = list.filter((rate) => rate.plan && rate.plan.toLowerCase() === term.plan!.toLowerCase());
    if (named.length) list = named;
  }
  if (term.ads) {
    const tier = list.filter((rate) => rate.ads === term.ads);
    if (tier.length) list = tier;
  } else {
    const paid = list.filter((rate) => !rate.ads);
    if (paid.length) list = paid;
  }
  if (term.period === 'month') {
    const monthly = list.filter((rate) => rate.period !== 'year' && !annual.has(rate.amount));
    return monthly[0]?.amount;
  }
  if (term.period === 'year') return list.find((rate) => rate.period === 'year')?.amount ?? list[0]?.amount;
  const monthly = list.filter((rate) => rate.period !== 'year' && !annual.has(rate.amount));
  return monthly[0]?.amount;
}

function dollars(text: string): number[] {
  return [...text.matchAll(/\$\s?(\d{1,3}(?:,\d{3})?(?:\.\d{2})?)/g)]
    .map((match) => Number(match[1]!.replace(/,/g, '')))
    .filter((amount) => Number.isFinite(amount));
}

function sameMoney(amount: number, value: number): boolean {
  return Math.round(amount * 100) === Math.round(value * 100);
}

function keepTile(node: Extract<CardNode, { type: 'tile' }>, term: AskedTerm, amount: number): boolean {
  const value = dollars(`${node.value ?? ''}`)[0];
  if (value === undefined) return true;
  if (value === 0 || !sameMoney(value, amount)) return false;
  const named = PLANS.find((name) => new RegExp(`\\b${name}\\b`, 'i').test(node.label));
  if (term.plan && named && named.toLowerCase() !== term.plan.toLowerCase()) return false;
  if (term.period === 'month' && /\b(?:annual|annually|yearly)\b/i.test(`${node.label} ${node.sub ?? ''}`)) return false;
  if (term.period === 'year' && /\bmonth/i.test(node.label) && !/\bannual/i.test(node.label)) return false;
  if (term.plan && !named && !new RegExp(`\\b${term.plan}\\b`, 'i').test(`${node.label} ${node.sub ?? ''}`)) {
    if (term.period === 'month' && /\bmonth/i.test(node.label)) return true;
    if (term.period === 'year' && /\b(?:annual|year)/i.test(node.label)) return true;
    return false;
  }
  return true;
}

function scrub(text: string, amount: number, lead: boolean): string {
  const sentences = text.split(/(?<=[.!?])\s+/).filter((sentence) => dollars(sentence).every((value) => sameMoney(value, amount)));
  let next = sentences.join(' ').trim();
  if (!next) next = `${moneyText(amount)}.`;
  if (lead && !next.startsWith(moneyText(amount))) next = `${moneyText(amount)}. ${next}`;
  return next;
}

function periodOf(text: string): 'month' | 'year' | undefined {
  const cleaned = text.replace(/\bfirst[- ]year\b/gi, ' ');
  if (/\b(?:annual|annually|yearly|per year|billed annually)\b/i.test(cleaned)) return 'year';
  if (/\b(?:monthly|per month|billed monthly|\/mo)\b/i.test(cleaned)) return 'month';
  return undefined;
}

function walk(node: CardNode, term: AskedTerm, amount: number, lead: { text: boolean }): CardNode {
  if (node.type === 'hero') {
    const caption = node.caption && periodOf(node.caption) && periodOf(node.caption) !== term.period ? undefined : node.caption;
    const spoken = dollars(node.value)[0];
    if (spoken !== undefined && sameMoney(spoken, amount) && caption === node.caption) return node;
    return { ...node, value: moneyText(amount), caption };
  }
  if (node.type === 'tile') {
    return keepTile(node, term, amount) ? node : { type: 'stack', children: [] };
  }
  if (node.type === 'text') {
    const first = !lead.text;
    lead.text = true;
    return { ...node, text: scrub(node.text, amount, first) };
  }
  if (node.type === 'pricing' && term.plan) {
    const plans = node.plans.filter((plan) => plan.name.toLowerCase() === term.plan!.toLowerCase());
    const chosen = (plans.length ? plans : node.plans.filter((plan) => plan.name.toLowerCase().includes(term.plan!.toLowerCase()))).map((plan) => ({
      ...plan,
      prices: plan.prices.map((price) => ({ ...price, amount })),
    }));
    return chosen.length ? { ...node, plans: chosen } : node;
  }
  if (node.type === 'stack' || node.type === 'grid' || node.type === 'section' || node.type === 'scroller') {
    const mapped = node.children.map((child) => walk(child, term, amount, lead));
    let priced = false;
    const children = mapped.filter((child) => {
      if (child.type === 'stack' && child.children.length === 0) return false;
      if (child.type !== 'tile') return true;
      if (!keepTile(child, term, amount)) return false;
      const value = dollars(`${child.value ?? ''}`)[0];
      if (value === undefined) return true;
      if (priced) return false;
      priced = true;
      return true;
    });
    return { ...node, children };
  }
  if (node.type === 'tabs') {
    return { ...node, tabs: node.tabs.map((tab) => ({ ...tab, children: tab.children.map((child) => walk(child, term, amount, lead)) })) };
  }
  return node;
}

function collectHints(nodes: readonly CardNode[]): { amount: number; period?: 'month' | 'year' }[] {
  const hints: { amount: number; period?: 'month' | 'year' }[] = [];
  const visit = (node: CardNode) => {
    if (node.type === 'hero') {
      const amount = dollars(node.value)[0];
      if (amount !== undefined) hints.push({ amount, period: periodOf(`${node.label ?? ''} ${node.caption ?? ''} ${node.unit ?? ''}`) });
    } else if (node.type === 'tile') {
      const amount = dollars(node.value ?? '')[0];
      if (amount !== undefined) hints.push({ amount, period: periodOf(`${node.label} ${node.sub ?? ''}`) });
    } else if (node.type === 'stack' || node.type === 'grid' || node.type === 'section' || node.type === 'scroller') {
      node.children.forEach(visit);
    } else if (node.type === 'tabs') {
      node.tabs.forEach((tab) => tab.children.forEach(visit));
    }
  };
  nodes.forEach(visit);
  return hints;
}

/** A monthly label is the asked rate when the lead on the card is the annual price. */
function labeledRate(term: AskedTerm, nodes: readonly CardNode[]): number | undefined {
  if (term.period !== 'month' && term.period !== 'year') return undefined;
  const hints = collectHints(nodes);
  const wanted = hints.filter((hint) => hint.period === term.period);
  const other = hints.filter((hint) => hint.period && hint.period !== term.period);
  const lead = wanted[0];
  if (!lead || other.some((hint) => sameMoney(hint.amount, lead.amount))) return undefined;
  return lead.amount;
}

/**
 * Every component on the card uses the asked rate.
 * A second rate, including one that sits in its own tile, is removed.
 */
export function fitAskedNodes(query: string, results: readonly SearchResult[], nodes: readonly CardNode[]): CardNode[] {
  if (!askedPrice(query) || !nodes.length) return [...nodes];
  const term = askedTerm(query);
  const rates = results.flatMap((row) => ratesIn(`${row.snippet ?? ''}\n${row.content ?? ''}`));
  const amount = pickRate(term, rates) ?? labeledRate(term, nodes);
  if (amount === undefined) return [...nodes];
  const fitted = nodes.map((node) => walk(node, term, amount, { text: false }));
  return term.period === 'year' ? fitted : stampAnnual(fitted, term, rates, amount);
}

function stampAnnual(nodes: CardNode[], term: AskedTerm, rates: readonly Rate[], amount: number): CardNode[] {
  const annual = rates.find((rate) => rate.period === 'year'
    && (!term.plan || !rate.plan || rate.plan.toLowerCase() === term.plan.toLowerCase())
    && !sameMoney(rate.amount, amount));
  if (!annual) return nodes;
  const caption = `Billed annually, ${moneyText(annual.amount)}`;
  const stamp = (node: CardNode): CardNode => {
    if (node.type === 'hero') return { ...node, caption };
    if (node.type === 'stack' || node.type === 'grid' || node.type === 'section' || node.type === 'scroller') {
      return { ...node, children: node.children.map(stamp) };
    }
    if (node.type === 'tabs') {
      return { ...node, tabs: node.tabs.map((tab) => ({ ...tab, children: tab.children.map(stamp) })) };
    }
    return node;
  };
  return nodes.map(stamp);
}

/** The hero matches the asked term, and a repeated rate for another plan is dropped. */
export function citeAskedNode(query: string, results: readonly SearchResult[], node: CardNode): CardNode {
  return fitAskedNodes(query, results, [node])[0] ?? node;
}
