import type { CardNode } from '../shared/card';
import { inferSeats } from '../shared/pricing';
import type { BillingBasis, Price, PricePeriod, PriceUnit } from '../shared/pricing';
import type { SearchResult } from '../shared/types';
import { compareSides, pricingSubject, softwarePriceAsk } from './patterns';

/**
 * Price and compare asks for software: each vendor's own pricing page leads,
 * the same kind of plan is compared, and a price with no vendor page is unverified.
 */

const AGGREGATOR_HOST = /(?:^|\.)(?:getpricepulse|pricepulse|capterra|trustradius|getapp|softwareadvice|saasworthy|vendr|spendflo|crozdesk|alternativeto|stackshare)\.|^(?:www\.)?g2\.com$/i;
const PLAN_SOURCE = '\\b(Business Standard|Business Plus|Business Starter|Professional|Enterprise|Business|Standard|Premium|Starter|Unlimited|Team|Plus|Pro|Free)\\b';
const MONEY_SOURCE = '\\$\\s?(\\d{1,5}(?:\\.\\d{1,2})?)';
const planWord = () => new RegExp(PLAN_SOURCE, 'gi');
const moneyWord = () => new RegExp(MONEY_SOURCE, 'g');
const PER_SEAT = /per\s+(?:user|seat|member|editor|license)|\/\s*(?:user|seat|member|editor)/i;

const STOP_TOKEN = new Set(['the', 'and', 'for', 'pro', 'plus', 'team', 'free', 'plan', 'price', 'pricing', 'cost', 'professional', 'standard', 'business', 'premium', 'starter', 'enterprise', 'app', 'software', 'google']);

export function priceAggregator(domainOrUrl: string): boolean {
  const host = hostOf(domainOrUrl);
  if (!host) return false;
  if (AGGREGATOR_HOST.test(host)) return true;
  const label = host.split('.')[0] ?? '';
  return /price|versus|compare/.test(label);
}

/** The brand token a vendor host would contain. "Slack Pro" is slack. "Google Workspace" is workspace. */
export function vendorToken(name: string): string {
  const words = name.toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length >= 3 && !STOP_TOKEN.has(word));
  return words[0] ?? name.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

export interface VendorPlan {
  vendor: string;
  plan: string;
  amount: number;
  unit: PriceUnit;
  period: PricePeriod;
  billing: BillingBasis;
  url: string;
  source: number;
  domain: string;
  tier: 'free' | 'paid' | 'enterprise';
}

function hostOf(domainOrUrl: string): string {
  const raw = domainOrUrl.trim();
  if (!raw) return '';
  try {
    if (raw.includes('://')) return new URL(raw).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return '';
  }
  return raw.replace(/^www\./, '').toLowerCase();
}

function tierOf(plan: string, amount: number): VendorPlan['tier'] {
  if (amount === 0 || /^free$/i.test(plan)) return 'free';
  if (/enterprise/i.test(plan)) return 'enterprise';
  return 'paid';
}

/** A page that is this product's own, not a roundup. A host that contains the brand wins; otherwise only a pricing URL. */
export function isVendorRow(product: string, row: Pick<SearchResult, 'domain' | 'url' | 'title'>): boolean {
  if (priceAggregator(row.domain || row.url)) return false;
  const title = row.title ?? '';
  if (/\b(?:vs\.?|versus)\b/i.test(title)) return false;
  const token = vendorToken(product);
  if (token.length < 3) return false;
  const host = hostOf(row.domain || row.url);
  const named = host.includes(token) || title.toLowerCase().includes(token);
  if (!named) return false;
  if (host.includes(token)) return true;
  let path = '';
  try {
    path = new URL(row.url).pathname.toLowerCase();
  } catch {
    path = '';
  }
  return /pric|plan/.test(path) || /pric|plan/.test(title.toLowerCase());
}

function vendorRows(product: string, results: readonly SearchResult[]): { row: SearchResult; source: number }[] {
  const matched = results
    .map((row, index) => ({ row, source: index + 1 }))
    .filter((item) => isVendorRow(product, item.row));
  const token = vendorToken(product);
  const onHost = matched.filter((item) => hostOf(item.row.domain || item.row.url).includes(token));
  return onHost.length ? onHost : matched;
}

function sentencesOf(text: string): string[] {
  return text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?\n])\s+|(?<=\.)(?=[A-Z])/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

/** The plan a sentence calls free. "Free for 10 users" is the Free plan. "Standard is free" is Standard. */
export function planClaimedFree(sentence: string): string | undefined {
  if (!/\bfree\b/i.test(sentence)) return undefined;
  const subject = sentence.match(new RegExp(`\\b(${PLAN_SOURCE})\\b\\s+(?:plan\\s+)?(?:is\\s+|are\\s+|costs?\\s+|:\\s*)?free\\b`, 'i'));
  if (subject?.[1] && !/^free$/i.test(subject[1])) return subject[1];
  if (/\bfree\s+plan\b/i.test(sentence)) return 'Free';
  if (/^\s*(?:the\s+)?free\b/i.test(sentence)) return 'Free';
  if (/\bfree\s+for\b/i.test(sentence)) return 'Free';
  return undefined;
}

/** Plans the source text itself calls free or a Free plan. */
export function plansCalledFree(corpus: string): string[] {
  const seen: string[] = [];
  for (const sentence of sentencesOf(corpus)) {
    const plan = planClaimedFree(sentence);
    if (!plan) continue;
    const name = /^free$/i.test(plan) ? 'Free' : plan;
    if (!seen.some((item) => item.toLowerCase() === name.toLowerCase())) seen.push(name);
  }
  return seen;
}

function userLimit(sentence: string): string {
  return sentence.match(/\b(?:up to\s+)?\d[\d,]*\s+users?\b/i)?.[0] ?? '';
}

function freeLine(plan: string, sentence: string): string {
  const name = /^free$/i.test(plan) ? 'Free' : plan;
  const limit = userLimit(sentence);
  return limit ? `${name} plan is free for ${limit}.` : `${name} plan is free.`;
}

/**
 * A free value stays only on a plan the source names as free.
 * A free value on any other plan moves to that plan, or becomes Unverified when the source names none.
 */
export function rewriteFreeSentence(sentence: string, corpus: string): string | undefined {
  const claimed = planClaimedFree(sentence);
  if (!claimed) return undefined;
  const allowed = plansCalledFree(corpus);
  if (allowed.some((plan) => plan.toLowerCase() === claimed.toLowerCase())) return undefined;
  if (allowed.length === 1) return freeLine(allowed[0]!, userLimit(sentence) ? sentence : corpus);
  return 'Unverified.';
}

function vendorCorpus(results: readonly SearchResult[]): string {
  return results
    .filter((row) => !priceAggregator(row.domain || row.url))
    .map((row) => `${row.title}. ${row.snippet ?? ''} ${row.content ?? ''}`)
    .join(' ');
}

function closestPlan(sentence: string, at: number): string | undefined {
  const plans = [...sentence.matchAll(planWord())];
  if (!plans.length) return undefined;
  let best = plans[0]!;
  let dist = Infinity;
  for (const plan of plans) {
    const d = Math.abs((plan.index ?? 0) - at);
    if (d < dist) {
      dist = d;
      best = plan;
    }
  }
  return best[1];
}

function billingOf(sentence: string): { billing: BillingBasis; period: PricePeriod } {
  const annual = /billed annually|yearly|annual|per year|\/\s*(?:yr|year)/i.test(sentence);
  const monthly = /per month|\/\s*mo(?:nth)?|a month|monthly/i.test(sentence);
  if (annual && !monthly) return { billing: 'annual', period: 'year' };
  return { billing: annual ? 'annual' : 'monthly', period: 'month' };
}

/** Plan and amount pairs a vendor page states. Amounts stay the published figure, never a team total. */
export function plansOnPage(vendor: string, row: SearchResult, source: number): VendorPlan[] {
  const text = `${row.title}. ${row.snippet ?? ''} ${row.content ?? ''}`.slice(0, 6000);
  const out: VendorPlan[] = [];
  const seen = new Set<string>();
  const push = (plan: string, amount: number, sentence: string) => {
    const name = plan.trim();
    if (!name || !Number.isFinite(amount) || amount < 0 || amount > 5000) return;
    const { billing, period } = billingOf(sentence);
    const unit: PriceUnit = PER_SEAT.test(sentence) || amount === 0 ? 'seat' : 'flat';
    const key = `${name.toLowerCase()}|${amount}|${billing}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push({
      vendor,
      plan: name,
      amount,
      unit: PER_SEAT.test(sentence) ? 'seat' : unit,
      period,
      billing,
      url: row.url,
      source,
      domain: hostOf(row.domain || row.url),
      tier: tierOf(name, amount),
    });
  };
  for (const sentence of sentencesOf(text)) {
    const amounts = [...sentence.matchAll(moneyWord())];
    if (!amounts.length) {
      const free = sentence.match(/\bFree\b/);
      if (free && /\bfree\b/i.test(sentence)) push('Free', 0, sentence);
      continue;
    }
    const perSeat = PER_SEAT.test(sentence);
    const cue = perSeat ? sentence.search(PER_SEAT) : -1;
    const chosen = perSeat
      ? amounts.reduce((best, item) => (Math.abs((item.index ?? 0) - cue) < Math.abs((best.index ?? 0) - cue) ? item : best))
      : amounts.length === 1
        ? amounts[0]
        : undefined;
    if (!chosen) continue;
    const plan = closestPlan(sentence, chosen.index ?? 0);
    if (plan) push(plan, Number(chosen[1]), sentence);
    if (/\bFree\b/.test(sentence) && plan?.toLowerCase() !== 'free') push('Free', 0, sentence);
  }
  return out;
}

export function plansForVendor(vendor: string, results: readonly SearchResult[]): VendorPlan[] {
  return vendorRows(vendor, results).flatMap((item) => plansOnPage(vendor, item.row, item.source));
}

function namesMatch(plan: string, asked: string): boolean {
  const left = plan.toLowerCase();
  const right = asked.toLowerCase();
  return left === right || left.includes(right) || right.includes(left);
}

/** The plan the question names next to this vendor ("Slack Pro", "Business Standard"). */
function askedPlan(question: string, vendor: string): string | undefined {
  const at = question.toLowerCase().indexOf(vendor.toLowerCase());
  if (at < 0) return undefined;
  const window = question.slice(at, at + vendor.length + 48).replace(/\b\d+[-\s]?person\s+team\b/gi, '').replace(/\b(?:small|tiny)\s+team\b/gi, '');
  return window.match(new RegExp(PLAN_SOURCE, 'i'))?.[1];
}

const TEAM_PLAN = /team|business|standard/i;

/** The plan to show: the one the question names, otherwise the paid team plan, never a free plan standing in for a paid one. */
export function pickPlan(question: string, vendor: string, plans: readonly VendorPlan[]): VendorPlan | undefined {
  const named = askedPlan(question, vendor);
  if (named) {
    const hit = plans.find((plan) => namesMatch(plan.plan, named) && plan.tier !== 'free');
    if (hit) return hit;
    const any = plans.find((plan) => namesMatch(plan.plan, named));
    if (any) return any;
  }
  const paid = plans.filter((plan) => plan.tier === 'paid');
  const wantsTeam = /\b(?:team|startup|people|person|users|small)\b/i.test(question);
  if (wantsTeam) {
    const team = paid.find((plan) => TEAM_PLAN.test(plan.plan));
    if (team) return team;
  }
  return paid[0] ?? plans.find((plan) => plan.tier === 'free');
}

function samePlan(question: string, vendor: string, picked: VendorPlan, plans: readonly VendorPlan[]): VendorPlan[] {
  const named = plans.filter((plan) => plan.plan.toLowerCase() === picked.plan.toLowerCase() && plan.url === picked.url);
  return named.length ? named : [picked];
}

function moneyText(amount: number): string {
  return Number.isInteger(amount) ? `$${amount}` : `$${amount.toFixed(2)}`;
}

function priceOf(plan: VendorPlan): Price {
  return {
    amount: plan.amount,
    currency: 'USD',
    unit: plan.unit,
    period: plan.period,
    billing: plan.billing,
    sourceUrl: plan.url,
  };
}

interface ListProduct {
  name: string;
  plans: VendorPlan[];
}

/** Category asks ("cheapest CRM") have no named vendors. Each pricing page is one product. */
function listProducts(results: readonly SearchResult[]): ListProduct[] {
  const groups = new Map<string, ListProduct>();
  results.forEach((row, index) => {
    if (priceAggregator(row.domain || row.url)) return;
    if (/\b(?:vs\.?|versus)\b/i.test(row.title)) return;
    const title = row.title ?? '';
    if (!/pric|plan/i.test(`${title} ${row.url}`)) return;
    const name = title
      .replace(/\b(?:official\s+)?(?:pricing|plans|prices?)\b/gi, ' ')
      .replace(/[|–—-].*$/, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (name.length < 2 || name.length > 40) return;
    const domain = hostOf(row.domain || row.url);
    const plans = plansOnPage(name, row, index + 1);
    if (!plans.length) return;
    const have = groups.get(domain);
    if (have) have.plans.push(...plans);
    else groups.set(domain, { name, plans });
  });
  return [...groups.values()];
}

function shownForQuestion(question: string, results: readonly SearchResult[]): { label: string; plans: VendorPlan[] }[] {
  const sides = compareSides(question);
  if (sides.length >= 2) {
    return sides.map((side) => {
      const found = plansForVendor(side, results);
      const picked = pickPlan(question, side, found);
      return { label: side, plans: picked ? samePlan(question, side, picked, found) : [] };
    });
  }
  if (/^(?:cheapest|best|top|affordable)\b/i.test(question.trim())) {
    const products = listProducts(results)
      .map((product) => {
        const picked = pickPlan(question, product.name, product.plans);
        return picked ? { label: product.name, plans: samePlan(question, product.name, picked, product.plans), amount: picked.amount } : undefined;
      })
      .filter((item): item is { label: string; plans: VendorPlan[]; amount: number } => !!item && item.plans.some((plan) => plan.tier !== 'free'))
      .sort((a, b) => a.amount - b.amount)
      .slice(0, 4);
    return products;
  }
  const subject = pricingSubject(question);
  if (subject.length < 2) return [];
  const found = plansForVendor(subject, results);
  const picked = pickPlan(question, subject, found);
  return [{ label: subject, plans: picked ? samePlan(question, subject, picked, found) : [] }];
}

function matchLabel(label: string, shown: { label: string; plans: VendorPlan[] }[]): { label: string; plans: VendorPlan[] } | undefined {
  const clean = label.trim();
  return shown.find((item) => item.label.toLowerCase() === clean.toLowerCase() || item.plans.some((plan) => namesMatch(plan.vendor, clean) || namesMatch(plan.plan, clean)));
}

function scrubProse(text: string, shown: { plans: VendorPlan[] }[], corpus: string): string {
  const plans = shown.flatMap((item) => item.plans);
  const allowed = plans.map((plan) => plan.amount);
  const sentences = sentencesOf(text).map((sentence) => {
    const paid = plans.find((plan) => plan.tier === 'paid' && plan.amount > 0 && new RegExp(`\\b${plan.plan.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(sentence));
    const retargeted = rewriteFreeSentence(sentence, corpus);
    if (retargeted) {
      if (paid && !/^Unverified/.test(retargeted)) return `${retargeted} ${paid.vendor} ${paid.plan} is ${moneyText(paid.amount)} per user.`;
      return retargeted;
    }
    if (paid && /\bfree\b/i.test(sentence) && !planClaimedFree(sentence)) return `${paid.vendor} ${paid.plan} is ${moneyText(paid.amount)} per user.`;
    if (!allowed.length) return sentence.replace(moneyWord(), '').replace(/\s{2,}/g, ' ').trim();
    return sentence.replace(moneyWord(), (raw) => {
      const n = Number(raw.replace(/[^\d.]/g, ''));
      return allowed.some((amount) => Math.abs(amount - n) < 0.01) ? raw : '';
    }).replace(/\s{2,}/g, ' ').replace(/\s+([,.])/g, '$1').trim();
  });
  return sentences.filter(Boolean).join(' ');
}

function tileFrom(label: string, plans: VendorPlan[]): Extract<CardNode, { type: 'tile' }> {
  const plan = plans.find((item) => item.billing === 'monthly') ?? plans[0]!;
  return {
    type: 'tile',
    label,
    value: moneyText(plan.amount),
    sub: `${plan.plan} · ${plan.unit === 'seat' ? 'per user' : 'flat'}${plan.billing === 'annual' ? ' · billed annually' : ''}`,
    source: plan.source,
  };
}

function pricingNode(existing: Extract<CardNode, { type: 'pricing' }>, shown: { label: string; plans: VendorPlan[] }[], question: string, corpus: string): CardNode | undefined {
  const ready = shown.filter((item) => item.plans.length);
  if (!ready.length) {
    const plans = existing.plans.map((plan) => {
      const spoken = `${plan.name} ${plan.note ?? ''}`;
      const retargeted = rewriteFreeSentence(spoken, corpus);
      const note = retargeted ? retargeted.replace(/\.$/, '') : planClaimedFree(spoken) ? plan.note : 'Unverified';
      return {
        ...plan,
        note,
        prices: plan.prices.map((price) => ({ ...price, amount: undefined, sourceUrl: undefined })),
      };
    });
    return { ...existing, plans };
  }
  const seats = inferSeats(question) ?? existing.seats;
  const plans = ready.map((item) => {
    const own = existing.plans.find((plan) => {
      const name = plan.name.toLowerCase();
      const label = item.label.toLowerCase();
      return name === label || name.includes(label) || label.includes(name);
    });
    const ownSpoken = `${own?.name ?? ''} ${own?.note ?? ''}`;
    const claimed = planClaimedFree(ownSpoken);
    const retargeted = claimed ? rewriteFreeSentence(ownSpoken, corpus) : undefined;
    const freeNote = retargeted
      ? (/^Unverified/.test(retargeted) ? undefined : retargeted)
      : claimed
        ? freeLine(claimed, userLimit(ownSpoken) ? ownSpoken : corpus)
        : undefined;
    return {
      name: item.label,
      note: freeNote ? `${freeNote.replace(/\.$/, '')}. ${item.plans[0]!.plan}` : item.plans[0]!.plan,
      prices: item.plans.map(priceOf),
    };
  });
  const billing = itemBilling(existing.billing, ready.flatMap((item) => item.plans));
  return { ...existing, seats, billing, plans };
}

function itemBilling(current: BillingBasis, plans: VendorPlan[]): BillingBasis {
  if (plans.some((plan) => plan.billing === current)) return current;
  return plans[0]?.billing ?? current;
}

function walk(node: CardNode, shown: { label: string; plans: VendorPlan[] }[], question: string, listAsk: boolean, corpus: string): CardNode {
  if (node.type === 'tile') {
    const spoken = `${node.label} ${node.value ?? ''} ${node.sub ?? ''}`;
    const retargeted = rewriteFreeSentence(spoken, corpus);
    if (retargeted) {
      return /^Unverified/.test(retargeted)
        ? { ...node, value: 'Unverified', sub: undefined, source: undefined }
        : { ...node, value: retargeted.replace(/\.$/, ''), sub: undefined };
    }
    const hit = matchLabel(node.label, shown);
    if (hit?.plans.length) return { ...tileFrom(hit.label, hit.plans), icon: node.icon, imageSrc: node.imageSrc };
    if (/\$\s?\d/.test(`${node.value ?? ''} ${node.sub ?? ''}`)) return { ...node, value: 'Unverified', sub: 'No vendor pricing page', source: undefined };
    return node;
  }
  if (node.type === 'pricing') {
    const next = pricingNode(node, shown, question, corpus);
    return next ?? node;
  }
  if (node.type === 'hero') {
    const next = scrubProse(node.value, shown, corpus);
    return next === node.value ? node : { ...node, value: next || 'Price not on the vendor page' };
  }
  if (node.type === 'text') {
    const next = scrubProse(node.text, shown, corpus);
    return next === node.text ? node : { ...node, text: next || 'Price not on the vendor page' };
  }
  if (node.type === 'table') {
    const rows = node.rows.map((row) => row.map((cell, index) => {
      const header = node.columns[index] ?? row[0] ?? '';
      if (/\bfree\b/i.test(cell)) {
        const retargeted = rewriteFreeSentence(`${header} ${cell}`, corpus);
        if (retargeted) return /^Unverified/.test(retargeted) ? 'Unverified' : retargeted.replace(/\.$/, '');
      }
      if (index === 0 || !/\$\s?\d/.test(cell)) return cell;
      const hit = matchLabel(header, shown) ?? matchLabel(row[0] ?? '', shown);
      if (!hit?.plans.length) return 'Unverified';
      const plan = hit.plans[0]!;
      return `${moneyText(plan.amount)} ${plan.plan} [${plan.source}]`;
    }));
    return { ...node, rows };
  }
  if (node.type === 'list' && listAsk) {
    const items = node.items.map((item) => {
      const retargeted = rewriteFreeSentence(`${item.text} ${item.meta ?? ''}`, corpus);
      if (retargeted) {
        return /^Unverified/.test(retargeted) ? { ...item, meta: 'Unverified', source: undefined } : { ...item, meta: retargeted.replace(/\.$/, '') };
      }
      const hit = matchLabel(item.text, shown);
      if (hit?.plans.length) {
        const plan = hit.plans[0]!;
        return { ...item, meta: `${plan.plan} ${moneyText(plan.amount)}`, source: plan.source };
      }
      if (/\$\s?\d/.test(`${item.text} ${item.meta ?? ''}`)) return { ...item, meta: 'Unverified', source: undefined };
      return item;
    });
    return { ...node, items };
  }
  if (node.type === 'stack' || node.type === 'grid' || node.type === 'section' || node.type === 'scroller') {
    return { ...node, children: node.children.map((child) => walk(child, shown, question, listAsk, corpus)) };
  }
  if (node.type === 'tabs') {
    return { ...node, tabs: node.tabs.map((tab) => ({ ...tab, children: tab.children.map((child) => walk(child, shown, question, listAsk, corpus)) })) };
  }
  return node;
}

/**
 * Rewrites price tiles, pricing nodes, and verdict lines so every figure comes from a vendor page.
 * A figure with no vendor page is Unverified and is not left as the reason one costs less.
 */
export function groundVendorPrices(question: string, results: readonly SearchResult[], nodes: ReadonlyMap<number, CardNode>): { index: number; node: CardNode }[] | undefined {
  if (!softwarePriceAsk(question)) return undefined;
  const shown = shownForQuestion(question, results);
  const corpus = vendorCorpus(results);
  const listAsk = compareSides(question).length < 2 && /^(?:cheapest|best|top|affordable)\b/i.test(question.trim());
  const patches: { index: number; node: CardNode }[] = [];
  for (const [index, node] of nodes) {
    const next = walk(node, shown, question, listAsk, corpus);
    if (JSON.stringify(next) !== JSON.stringify(node)) patches.push({ index, node: next });
  }
  if (!patches.length && listAsk && shown.some((item) => item.plans.length)) {
    const tiles = shown.filter((item) => item.plans.length).map((item) => tileFrom(item.label, item.plans));
    const index = [...nodes.keys()].sort((a, b) => a - b).find((key) => {
      const node = nodes.get(key);
      return node && node.type !== 'actions' && node.type !== 'citations';
    });
    if (index !== undefined && tiles.length) patches.push({ index, node: { type: 'grid', cols: tiles.length >= 3 ? 3 : 2, gap: 'md', children: tiles } });
  }
  return patches.length ? patches : undefined;
}

/** Vendor pricing pages lead. Comparison sites follow them. */
export function leadVendorRows<T extends Pick<SearchResult, 'domain' | 'url' | 'title'>>(query: string, rows: readonly T[]): T[] {
  if (!softwarePriceAsk(query) || rows.length < 2) return [...rows];
  const sides = compareSides(query);
  const names = sides.length >= 2 ? sides : [pricingSubject(query)].filter((name) => name.length >= 2);
  const rank = (row: T) => {
    if (priceAggregator(row.domain || row.url)) return 2;
    if (names.some((name) => isVendorRow(name, row))) return 0;
    if (/pric|plan/i.test(`${row.title} ${row.url}`)) return 0;
    return 1;
  };
  return rows
    .map((row, index) => ({ row, index, rank: rank(row) }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map((item) => item.row);
}
