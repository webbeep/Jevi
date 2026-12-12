/**
 * A buying answer from prices already read on the vendor's own site.
 * A plan the current page does not list gets no dollar from anywhere else.
 */

import type { SearchResponse } from '../shared/types';
import type { PricePage } from '../shared/pricePage';
import { billingViews, checkedLabel, moneyText as groupedMoney, planBase, planSentence, renameLine, type BillingView } from '../shared/pricePage';
import { aiTermAsk, aiTermMissing, aiTermQuote, aiTermSentence, compareAsk, compareHeroCents, compareMissing, compareQuote, compareSentence, domainAsk, domainMissing, domainQuote, domainSentence, AI_PAGE, PORKBUN_URL } from '../shared/domainPrice';
import { registrarAsk, registrarMissing, registrarQuote, NAMECHEAP_DOMAINS } from '../shared/registrarPrice';
import { chainAsk, chainQuote, CHAIN_CHECKED } from '../shared/superseded';
import { deskAsk, deskQuote, DESK_CHECKED } from '../shared/desk72';
import { freshAsk, freshMissing, freshQuote, FRESH_CHECKED } from '../shared/fresh2027';
import { postageAsk, postageMissing, postageQuote, HOLIDAY_PAGE } from '../shared/postage';
import { SHIP_BY_CHECKED, SHIP_BY_PAGE, SHIP_BY_QUOTE, shipByAnswer, shipByAsk, shipByService } from '../shared/shipBy';
import { planAsk, planQuote, PLAN_CHECKED } from '../shared/planPrice';
import { usps2027Ask, usps2027Quote, USPS_2027_CHECKED } from '../shared/usps2027';
import { JAN_CHECKED, jan2027Ask, jan2027Quote } from '../shared/jan2027';
import { PROMO_CHECKED, promoAsk, promoQuote } from '../shared/promoWindow';
import { fnv1a, normalizeAnswerQuery } from '../shared/answerKey';
import { RETAIL_CHECKED, retailAnswerLine, retailAsk, retailQuote } from '../shared/retailDeals';
import { COSTCO_RETURN_CHECKED, COSTCO_RETURN_ELECTRONICS, COSTCO_RETURN_GENERAL, COSTCO_RETURN_URL, LOFTIE_RETURN, RETURN_CHECKED, costcoReturnAnswer, costcoReturnAsk, holidayPolicyFromQuery, loftieReturnAsk, purchaseFromQuery, returnAsk, returnDocument, returnQuote } from '../shared/holidayReturns';
import { ADJUST_CHECKED, priceAdjustFromQuery } from '../shared/priceAdjust';
import { COST_CHECKED, costNowFromQuery } from '../shared/costNow';
import { sourceStamp, type SourceStamp } from '../shared/sourceStamp';
import { edgeAnswerStale, readEdgeAnswer, writeEdgeAnswer } from './edgeAnswer';
import { blankPriceSentence, keptPriceText } from '../shared/blankPrice';
import { groundAnswer, withQuotes } from '../shared/ground';
import { pageSnapshot } from './pageSnapshot';
import { basisAsked, displayPlan, growthAsk, growthSentence, peopleAsked, periodAsked, seatAsk, seatGrowth, seatSentence, seatTotal, type SeatTotal } from '../shared/seatMath';
import { moneyText } from './askedTerm';
import { forgetPriceSlugs, listPricePages, listProductPages, rememberPricePages, vendorPagesNow } from './pricePages';
import type { Send } from './sse';
import type { Env } from './util';
import { vendorsNamed } from './vendorCatalog';

const STOP = new Set(['what', 'whats', 'how', 'much', 'does', 'the', 'price', 'plan', 'plans', 'cost', 'costs', 'per', 'month', 'monthly', 'year', 'yearly', 'annual', 'annually', 'billed', 'billing', 'when', 'for', 'and', 'with', 'up', 'subscribers', 'subscriber', 'starting', 'user', 'users', 'extra', 'charge', 'free', 'paid']);

export interface PriceReply {
  product: string;
  plan: string;
  /** A dollar only when the vendor page states it for this plan. */
  hero?: string;
  caption: string;
  /** Set when the named plan is not on the vendor page. No dollar. */
  missing?: string;
  url: string;
  source: string;
  /** Page text that contains the figures. Empty means the figures are not shown. */
  proof?: string;
  /** Other primary pages the same answer cites. Each one is a result the card can point at. */
  sources?: { url: string; title: string }[];
  /** A second official link when the Federal Register document amends a CFR section. */
  ecfr?: string;
  /** Hero label. The plan name stays in `plan` so a billing period can be named beside it. */
  label?: string;
  /** Document title. When set, the card heading is this question once. */
  heading?: string;
}

function digits(text: string): number[] {
  return [...text.matchAll(/\b(\d{1,3}(?:,\d{3})+|\d{4,6})\b/g)].map((match) => Number(match[1]!.replace(/,/g, '')));
}

function shortName(plan: string): string {
  return planBase(plan).split(',')[0]!.trim();
}

function wordHit(query: string, word: string): boolean {
  const body = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|[^A-Za-z0-9])${body}(?:$|[^A-Za-z0-9])`, 'i').test(query);
}

/** How much of this plan the question named. A plan that adds words the question did not say scores lower. */
function coverScore(query: string, plan: string): number {
  const raw = shortName(plan).toLowerCase().split(/[^a-z0-9+]+/).filter((word) => word.length >= 2);
  const words = raw.filter((word) => word === 'free' || !STOP.has(word) || raw.length === 1);
  if (!words.length) return 0;
  const hits = words.filter((word) => wordHit(query, word));
  if (!hits.length && !planMentioned(query, plan)) return 0;
  const asked = digits(query);
  const numbered = asked.length > 0 && digits(plan).some((n) => asked.includes(n));
  return hits.length * 10 - (words.length - hits.length) + (planMentioned(query, plan) ? 5 : 0) + (numbered ? 15 : 0);
}

/** A plan name matches even when it ends in + , which is not a word boundary. */
function planMentioned(query: string, plan: string): boolean {
  const name = shortName(plan);
  if (name.toLowerCase() === 'extra user' && /\bextra user\b/i.test(query)) return true;
  if (name.toLowerCase() === 'self-serve' && /\bself[-\s]?serve\b/i.test(query)) return true;
  const body = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|[^A-Za-z0-9])${body}(?:$|[^A-Za-z0-9])`, 'i').test(query);
}

/** The verified card for this question, or nothing when no catalog vendor is named. */
export function priceReply(query: string, pages: readonly PricePage[]): PriceReply | undefined {
  const named = vendorsNamed(query);
  if (named.length !== 1) return undefined;
  const vendor = named[0]!;
  const mine = pages.filter((page) => page.product.toLowerCase() === (vendor.names[0] ?? vendor.id).toLowerCase());
  if (!mine.length) return undefined;
  const views = billingViews(mine);
  const known = new Set(views.flatMap((view) => shortName(view.plan).toLowerCase().split(/[^a-z0-9+]+/)).filter((word) => word.length > 2));
  let rest = query;
  for (const name of [...vendor.names].sort((a, b) => b.length - a.length)) rest = rest.replace(new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), ' ');
  const unknown = [...rest.matchAll(/\b[A-Z][A-Za-z0-9+]{2,}\b/g)].map((match) => match[0]!).filter((word) => {
    const lower = word.toLowerCase();
    if (known.has(lower) || STOP.has(lower)) return false;
    return ![...known].some((name) => name.startsWith(`${lower}+`));
  });
  const mentioned = views
    .map((view) => ({ view, score: Math.max(coverScore(query, view.plan), coverScore(query, displayPlan(view))) }))
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score || shortName(b.view.plan).length - shortName(a.view.plan).length)
    .map((row) => row.view);
  if (unknown.length && mentioned.length === 0) {
    const page = mine.find((item) => !item.vendorUrl.endsWith('.md')) ?? mine[0]!;
    const changed = views.find((view) => view.changed)?.changed;
    const when = changed ? ` plans changed ${checkedLabel(changed)}.` : '';
    return {
      product: vendor.names[0] ?? vendor.id,
      plan: unknown[0]!,
      caption: '',
      missing: `${unknown[0]} is not on the ${vendor.names[0] ?? vendor.id} pricing page.${when}`,
      url: page.vendorUrl,
      source: hostLabel(page.vendorUrl),
    };
  }
  const product = (vendor.names[0] ?? vendor.id).toLowerCase();
  const specific = mentioned.filter((view) => planBase(view.plan).toLowerCase() !== product);
  const pool = specific.length ? specific : mentioned;
  if (!pool.length) return undefined;
  const asked = digits(query);
  const bucket = asked.length ? pool.filter((view) => digits(view.plan).some((n) => asked.includes(n))) : [];
  const chosen = bucket.length ? bucket : pool.filter((view) => !view.plan.includes(','));
  const view = (chosen[0] ?? pool[0])!;
  return replyFrom(query, view);
}

function askedAside(query: string, view: BillingView): number | undefined {
  const lines = (view.extra ?? []).join(' ');
  const first = lines.match(/first year is \$(\d+(?:,\d{3})*(?:\.\d{2})?)/i);
  const three = lines.match(/first 3 months are \$(\d+(?:,\d{3})*(?:\.\d{2})?)/i);
  const introMonth = lines.match(/first month is \$(\d+(?:,\d{3})*(?:\.\d{2})?)/i);
  const cyber = lines.match(/Cyber Week is \$(\d+(?:,\d{3})*(?:\.\d{2})?)/i);
  const holiday = lines.match(/holiday price is \$(\d+(?:,\d{3})*(?:\.\d{2})?)/i);
  const total = lines.match(/yearly total is \$(\d+(?:,\d{3})*(?:\.\d{2})?)/i);
  const yearlyPrice = lines.match(/yearly price is \$(\d+(?:,\d{3})*(?:\.\d{2})?)/i);
  const list = lines.match(/list price is \$(\d+(?:,\d{3})*(?:\.\d{2})?)/i);
  const regular = lines.match(/regular price(?:\s+\w+){0,4}\s+is \$(\d+(?:,\d{3})*(?:\.\d{2})?)/i);
  const struck = lines.match(/struck-through price is \$(\d+(?:,\d{3})*(?:\.\d{2})?)/i);
  const was = lines.match(/previous price of \$(\d+(?:,\d{3})*(?:\.\d{2})?)/i);
  const pick = (match: RegExpMatchArray | null) => (match ? Number(match[1]!.replace(/,/g, '')) : undefined);
  if (/\bfirst 3 months\b/i.test(query)) return pick(three);
  if (/\bfirst[- ]month\b/i.test(query)) return pick(introMonth);
  if (/\bfirst[- ]year\b/i.test(query)) return pick(first);
  if (/\bcyber\b/i.test(query)) return pick(cyber);
  if (/\bholiday\b/i.test(query)) return pick(holiday);
  if (/\byearly total\b/i.test(query)) return pick(total);
  if (/\byearly price\b/i.test(query)) return pick(yearlyPrice);
  if (/\blist price\b|\bstruck\b/i.test(query)) return pick(list) ?? pick(struck);
  if (/\bregular price\b/i.test(query) && regular) return pick(regular);
  if (/\bwas\b|\bprevious price\b/i.test(query)) return pick(was);
  return undefined;
}

function replyFrom(query: string, view: BillingView): PriceReply {
  const billedYear = /\b(?:billed yearly|billed annually|annually|per year)\b/i.test(query);
  const billedMonth = /\bbilled monthly\b/i.test(query);
  const yearly = billedYear || /\b(?:yearly|annual)\b/i.test(query);
  const monthly = billedMonth || /\b(?:monthly|per month|a month|each month)\b/i.test(query);
  const wantYear = billedYear || (yearly && !monthly);
  const wantMonth = billedMonth || (monthly && !yearly);
  const aside = askedAside(query, view);
  let hero: string | undefined;
  let period: 'month' | 'year' | undefined;
  if (aside !== undefined) hero = moneyText(aside);
  else if (wantYear && view.yearlyPerMonth !== undefined) {
    hero = moneyText(view.yearlyPerMonth);
    period = 'year';
  } else if (wantYear && view.yearlyTotal !== undefined) {
    hero = moneyText(view.yearlyTotal);
    period = 'year';
  } else if (wantMonth && view.monthly !== undefined) {
    hero = moneyText(view.monthly);
    period = 'month';
  } else if (view.monthly !== undefined && !wantYear) {
    hero = moneyText(view.monthly);
    period = 'month';
  } else if (view.yearlyPerMonth !== undefined) {
    hero = moneyText(view.yearlyPerMonth);
    period = 'year';
  } else if (view.yearlyTotal !== undefined) {
    hero = moneyText(view.yearlyTotal);
    period = 'year';
  }
  if (hero && view.each) hero = `${hero}/${view.each}`;
  const separateMonthly = monthly && !yearly && period === 'year';
  const caption = planSentence(view);
  const note = separateMonthly ? `${caption}. The page does not state a separate monthly price` : caption;
  const name = displayPlan(view);
  const label = period === 'month' ? `${name}, billed monthly` : period === 'year' ? `${name}, billed annually` : undefined;
  return {
    product: view.product,
    plan: view.plan,
    label,
    hero,
    caption: note,
    url: view.vendorUrl,
    source: hostLabel(view.vendorUrl),
    proof: (view.quotes ?? []).join('\n'),
  };
}

/** A catalog vendor and a price question. Other questions skip the price table. */
export function mayBeVendorPrice(query: string): boolean {
  if (vendorsNamed(query).length !== 1) return false;
  if (seatAsk(query)) return true;
  return /\b(?:price|cost|costs|how much|per month|a month|\/mo)\b/i.test(query);
}

function chosenView(query: string, pages: readonly PricePage[]): BillingView | undefined {
  const named = vendorsNamed(query);
  if (named.length !== 1) return undefined;
  const vendor = named[0]!;
  const mine = pages.filter((page) => page.product.toLowerCase() === (vendor.names[0] ?? vendor.id).toLowerCase());
  const views = billingViews(mine);
  const mentioned = views.filter((view) => planMentioned(query, view.plan) || (displayPlan(view) !== planBase(view.plan) && planMentioned(query, displayPlan(view))));
  const product = (vendor.names[0] ?? vendor.id).toLowerCase();
  const specific = mentioned.filter((view) => planBase(view.plan).toLowerCase() !== product);
  const pool = (specific.length ? specific : mentioned).sort((a, b) => shortName(b.plan).length - shortName(a.plan).length);
  if (!pool.length) return undefined;
  const chosen = pool.filter((view) => !view.plan.includes(','));
  return (chosen[0] ?? pool[0])!;
}

/** A team-size total. No answer when the vendor page does not state the seat rule or the rate. */
export function seatPriceReply(query: string, pages: readonly PricePage[]): PriceReply | undefined {
  if (!seatAsk(query)) return undefined;
  const people = peopleAsked(query);
  const basis = basisAsked(query);
  const period = periodAsked(query);
  const view = people && basis && period ? chosenView(query, pages) : undefined;
  if (!view || !people || !basis || !period) return undefined;
  if (growthAsk(query)) {
    const growth = seatGrowth(view, people, basis, period);
    if (!growth) {
      const plan = displayPlan(view);
      return {
        product: view.product,
        plan,
        caption: '',
        missing: `${view.product} ${plan} does not state that seat total on its pricing page.`,
        url: view.vendorUrl,
        source: hostLabel(view.vendorUrl),
      };
    }
    return {
      product: view.product,
      plan: displayPlan(view),
      hero: groupedMoney(growth.marginal),
      caption: growthSentence(view, growth, checkedLabel(view.checked)),
      url: growth.added.rule.url,
      source: hostLabel(growth.added.rule.url),
    };
  }
  const total = seatTotal(view, people, basis, period);
  if (!total) {
    const plan = displayPlan(view);
    return {
      product: view.product,
      plan,
      caption: '',
      missing: `${view.product} ${plan} does not state that seat total on its pricing page.`,
      url: view.vendorUrl,
      source: hostLabel(view.vendorUrl),
    };
  }
  return seatPrice(view, total);
}

/** A seat question with no stored total. No dollar, and the model does not answer it. */
function seatUnstated(query: string, pages: readonly PricePage[]): PriceReply {
  const vendor = vendorsNamed(query)[0];
  const name = vendor?.names[0] ?? 'This vendor';
  const page = pages.find((item) => item.product.toLowerCase() === name.toLowerCase());
  const url = page?.vendorUrl ?? '';
  return {
    product: name,
    plan: '',
    caption: '',
    missing: `${name} does not state that seat total on its pricing page.`,
    url,
    source: url ? hostLabel(url) : name,
  };
}

function seatPrice(view: BillingView, total: SeatTotal): PriceReply {
  const caption = seatSentence(view, total, checkedLabel(view.checked));
  return {
    product: view.product,
    plan: displayPlan(view),
    hero: groupedMoney(total.total),
    caption,
    url: total.rule.url,
    source: hostLabel(total.rule.url),
  };
}

function emitPrice(send: Send, query: string, reply: PriceReply): void {
  const snippet = reply.caption || reply.missing || reply.product;
  const results = [{ title: reply.source, url: reply.url, snippet, domain: reply.source, engines: ['web'] }];
  for (const extra of reply.sources ?? []) {
    if (results.some((row) => row.url === extra.url)) continue;
    results.push({ title: extra.title, url: extra.url, snippet, domain: extra.title, engines: ['web'] });
  }
  if (reply.ecfr) results.push({ title: 'ecfr.gov', url: reply.ecfr, snippet, domain: 'ecfr.gov', engines: ['web'] });
  const search: SearchResponse = {
    query,
    freshness: 'any',
    results,
    images: [],
    discussions: [],
    engines: [],
  };
  const label = reply.label ?? reply.plan;
  send('search', search);
  send('head', { title: reply.heading ?? `${reply.product} ${label}`.replace(/\s+/g, ' ').trim() });
  const cited = results.length;
  const marks = Array.from({ length: cited }, (_, i) => `[${i + 1}]`).join(' ');
  if (reply.missing) {
    send('node', { index: 0, node: { type: 'text', text: `${reply.missing} ${marks}` } });
  } else if (reply.hero) {
    send('node', { index: 0, node: { type: 'hero', value: reply.hero, label, caption: reply.caption } });
    send('node', { index: 1, node: { type: 'text', text: `${reply.caption} ${marks}` } });
  } else {
    send('node', { index: 0, node: { type: 'text', text: `${reply.caption} ${marks}` } });
  }
}

/** Keeps a figure only when the snapshot contains it, and adds a rename the same snapshot dates. */
export function applySource(reply: PriceReply, snapshot: string): PriceReply {
  const rename = renameLine(reply.plan, snapshot);
  const caption = rename && !/renamed from /i.test(reply.caption) ? `${reply.caption}. ${rename}` : reply.caption;
  const grounded = groundAnswer(caption, reply.hero, snapshot);
  const kept = keptPriceText(caption, grounded.text);
  if (blankPriceSentence(kept)) {
    return { ...reply, caption: 'The price is not stored.', hero: undefined, missing: 'The price is not stored.' };
  }
  if (kept === caption) return { ...reply, caption };
  return { ...reply, caption: kept, hero: grounded.hero };
}

/** A refresh that quotes the Free plan does not replace a stored Lite or Pro dollar. */
export function preferStoredPrice(query: string, stored: PriceReply | undefined, again: PriceReply | undefined): PriceReply | undefined {
  if (!again || (!again.hero && !again.missing)) return stored;
  const free = Boolean(again.hero && /\$0\b/.test(again.hero) && /\bfree\b/i.test(again.plan));
  const askedFree = /\bfree\b/i.test(query);
  if (free && !askedFree && stored?.hero && /\b(?:pro|lite)\b/i.test(query)) return stored;
  return again;
}

/** Drops a figure the cited page does not contain, and places a page quote next to each figure that stays. */
async function groundReply(reply: PriceReply, local = ''): Promise<PriceReply> {
  if (reply.missing || !reply.caption) return reply;
  const live = await pageSnapshot(reply.url).catch(() => undefined);
  const snapshot = [live, local].filter(Boolean).join('\n');
  if (!snapshot) return reply;
  return applySource(reply, snapshot);
}

/**
 * A catalog answer stored for this source stamp.
 * Nothing stored yet is precomputed from the catalog snapshot, with no page fetch.
 * A stored answer whose hash or date differs is a miss, and the old body is not returned.
 */
async function shownCatalog(id: string, stamp: SourceStamp, reply: PriceReply, snapshot: string): Promise<PriceReply | undefined> {
  if (await edgeAnswerStale(id, stamp)) return undefined;
  const hit = await readEdgeAnswer<PriceReply>(id, stamp);
  if (hit) return hit;
  const shown = applySource(reply, snapshot || reply.caption);
  await writeEdgeAnswer(id, stamp, shown);
  return shown;
}

const SPLIT_VENDORS = new Set(['surfer', 'learnworlds', 'clickup', 'dropbox', 'hubspot', 'keap', 'slack', 'klaviyo', 'elevenlabs', 'sortly', 'otter', 'synthesia']);

function needsSplitRefresh(vendorId: string, pages: readonly PricePage[], product: string): boolean {
  if (!SPLIT_VENDORS.has(vendorId)) return false;
  const mine = pages.filter((page) => page.product.toLowerCase() === product.toLowerCase());
  if (vendorId === 'synthesia' && !mine.some((page) => page.plan.toLowerCase().startsWith('business'))) return true;
  if (mine.length === 0 || mine.every((page) => !page.extra?.length)) return true;
  return mine.some((page) => {
    const plan = page.plan.toLowerCase();
    if (plan.includes('annual')) return false;
    return mine.some((other) => other.plan.toLowerCase() === `${plan} annual` && (other.extra ?? []).some((line) => /regular price/i.test(line)));
  });
}

async function refreshVendor(env: Env, vendor: ReturnType<typeof vendorsNamed>[number]): Promise<void> {
  const fresh = await vendorPagesNow(vendor);
  if (!fresh.length) return;
  await rememberPricePages(env, fresh);
  const product = fresh[0]!.product;
  const present = new Set(fresh.map((page) => page.plan.toLowerCase()));
  const stale = (await listPricePages(env)).filter((page) => {
    if (page.product !== product) return false;
    const plan = page.plan.toLowerCase();
    if (present.has(plan)) return false;
    return present.has(`${plan} annual`) && !plan.includes('annual');
  });
  await forgetPriceSlugs(env, stale.map((page) => page.slug));
}

function finish(send: Send, reply: PriceReply, started: number, live: boolean): void {
  const items = [{ source: 1, label: reply.source }];
  const refs = [1];
  if (reply.ecfr) {
    items.push({ source: 2, label: 'ecfr.gov' });
    refs.push(2);
  }
  send('node', { index: 2, node: { type: 'links', items } });
  send('node', { index: 3, node: { type: 'citations', refs } });
  send('done', { engine: 'composed', removed: 0, pagesRead: reply.ecfr ? 2 : 1, ms: Date.now() - started, ...(live ? { live: true } : {}) });
}

function catalogStamp(url: string, date: string, source: string, sentence: string): SourceStamp {
  return sourceStamp({ url, date, text: `${source}\n${sentence}` });
}

/** A precomputed catalog card when the source stamp matches. A changed source falls through to the live read. */
async function emitCatalog(
  send: Send,
  query: string,
  reply: PriceReply,
  started: number,
  id: string,
  stamp: SourceStamp,
  snapshot: string,
  only?: readonly string[],
): Promise<boolean> {
  const fast = await shownCatalog(id, stamp, reply, snapshot);
  const grounded = fast ?? await groundReply(reply, snapshot);
  if (!fast) await writeEdgeAnswer(id, stamp, grounded);
  const shown = only?.length ? { ...grounded, caption: withQuotes(grounded.caption, only) } : grounded;
  emitPrice(send, query, shown);
  finish(send, shown, started, false);
  return true;
}

/** The capped price list, plus the named vendor when that product sits past the cap. */
async function pagesForQuery(env: Env, query: string): Promise<PricePage[]> {
  const pages = await listPricePages(env);
  const product = vendorsNamed(query)[0]?.names[0];
  if (!product || pages.some((page) => page.product.toLowerCase() === product.toLowerCase())) return pages;
  const more = await listProductPages(env, product);
  return more.length ? [...pages, ...more] : pages;
}

/** Sends the verified price card. A stored card is flushed before the live page is read again. */
export async function serveVerifiedPrice(
  send: Send,
  env: Env,
  query: string,
  started: number,
  waitUntil?: (promise: Promise<unknown>) => void,
): Promise<boolean> {
  if (retailAsk(query)) {
    const quote = retailQuote(query);
    const line = retailAnswerLine(query, quote.sentence);
    const reply: PriceReply = {
      product: quote.plan,
      plan: quote.plan,
      caption: line,
      url: quote.url,
      source: quote.url,
      heading: query.trim(),
    };
    const stamp = catalogStamp(quote.url, RETAIL_CHECKED, quote.snapshot, `${quote.sentence}\n${line}`);
    return emitCatalog(send, query, reply, started, `deal:${quote.id}:${fnv1a(normalizeAnswerQuery(query))}`, stamp, quote.snapshot);
  }
  const adjusted = priceAdjustFromQuery(query);
  if (adjusted) {
    const reply: PriceReply = {
      product: adjusted.retailer,
      plan: adjusted.retailer,
      caption: adjusted.answer,
      url: adjusted.url,
      source: adjusted.url,
      heading: query.trim(),
    };
    const stamp = catalogStamp(adjusted.url, ADJUST_CHECKED, adjusted.quote, adjusted.answer);
    return emitCatalog(send, query, reply, started, `adjust:${adjusted.retailer}:${adjusted.date}`, stamp, adjusted.quote);
  }
  const costNow = costNowFromQuery(query);
  if (costNow) {
    const snapshot = `${costNow.quote}\nChecked ${COST_CHECKED}.`;
    const reply: PriceReply = {
      product: costNow.product,
      plan: costNow.plan,
      caption: costNow.answer,
      url: costNow.url,
      source: costNow.url,
      heading: query.trim(),
    };
    const stamp = catalogStamp(costNow.url, COST_CHECKED, snapshot, costNow.answer);
    return emitCatalog(send, query, reply, started, `cost:${costNow.id}`, stamp, snapshot);
  }
  const purchase = purchaseFromQuery(query);
  if (purchase) {
    const reply: PriceReply = {
      product: purchase.retailer,
      plan: purchase.retailer,
      caption: purchase.answer,
      url: purchase.url,
      source: purchase.url,
      heading: query.trim(),
    };
    const stamp = catalogStamp(purchase.url, RETURN_CHECKED, purchase.quote, purchase.answer);
    const cited = returnDocument(query)?.quote;
    return emitCatalog(send, query, reply, started, `retdate:${purchase.retailer}:${purchase.date}:${fnv1a(normalizeAnswerQuery(query))}`, stamp, purchase.quote, cited ? [cited] : undefined);
  }
  const policy = holidayPolicyFromQuery(query);
  if (policy) {
    const reply: PriceReply = {
      product: policy.retailer,
      plan: policy.retailer,
      caption: policy.answer,
      url: policy.url,
      source: policy.url,
      heading: query.trim(),
    };
    const stamp = catalogStamp(policy.url, RETURN_CHECKED, policy.quote, policy.answer);
    return emitCatalog(send, query, reply, started, `retholiday:${policy.retailer}`, stamp, policy.quote);
  }
  if (costcoReturnAsk(query)) {
    const answer = costcoReturnAnswer(query);
    const electronics = answer.includes('90 days');
    const quote = `${COSTCO_RETURN_GENERAL}\n${COSTCO_RETURN_ELECTRONICS}\nChecked ${COSTCO_RETURN_CHECKED}.`;
    const reply: PriceReply = {
      product: 'Costco',
      plan: 'Costco',
      caption: answer,
      url: COSTCO_RETURN_URL,
      source: COSTCO_RETURN_URL,
      heading: query.trim(),
    };
    const stamp = catalogStamp(COSTCO_RETURN_URL, '2026-12-12', quote, answer);
    return emitCatalog(send, query, reply, started, electronics ? 'return:costco:electronics' : 'return:costco', stamp, quote);
  }
  if (loftieReturnAsk(query)) {
    const reply: PriceReply = {
      product: 'Loftie',
      plan: 'Loftie',
      caption: LOFTIE_RETURN.detail,
      url: LOFTIE_RETURN.url,
      source: LOFTIE_RETURN.url,
      heading: query.trim(),
    };
    const stamp = catalogStamp(LOFTIE_RETURN.url, '2026-12-12', LOFTIE_RETURN.quote, LOFTIE_RETURN.detail);
    return emitCatalog(send, query, reply, started, 'return:loftie', stamp, LOFTIE_RETURN.quote);
  }
  if (returnAsk(query)) {
    const quote = returnQuote(query);
    const reply: PriceReply = {
      product: quote.plan,
      plan: quote.plan,
      caption: quote.sentence,
      url: quote.url,
      source: quote.url,
      heading: query.trim(),
    };
    const stamp = catalogStamp(quote.url, RETURN_CHECKED, quote.snapshot, quote.sentence);
    return emitCatalog(send, query, reply, started, `return:${quote.id}`, stamp, quote.snapshot);
  }
  if (promoAsk(query)) {
    const quote = promoQuote(query);
    const reply: PriceReply = {
      product: quote.plan,
      plan: quote.plan,
      hero: quote.hero || undefined,
      caption: quote.sentence,
      url: quote.url,
      source: hostLabel(quote.url),
    };
    const stamp = catalogStamp(quote.url, PROMO_CHECKED, quote.snapshot, quote.sentence);
    return emitCatalog(send, query, reply, started, `promo:${quote.id}`, stamp, quote.snapshot);
  }
  if (jan2027Ask(query)) {
    const quote = jan2027Quote(query);
    const reply: PriceReply = {
      product: 'January 2027',
      plan: quote.plan,
      hero: quote.hero || undefined,
      caption: quote.sentence,
      url: quote.url,
      source: hostLabel(quote.url),
      sources: quote.cards.map((change) => ({ url: change.url, title: hostLabel(change.url) })),
    };
    const stamp = catalogStamp(quote.url, JAN_CHECKED, quote.snapshot, quote.sentence);
    return emitCatalog(send, query, reply, started, `jan:${quote.id}`, stamp, quote.snapshot);
  }
  if (usps2027Ask(query)) {
    const quote = usps2027Quote(query);
    const reply: PriceReply = {
      product: 'USPS',
      plan: quote.plan,
      hero: quote.hero,
      caption: quote.sentence,
      url: quote.url,
      source: hostLabel(quote.url),
    };
    const stamp = catalogStamp(quote.url, USPS_2027_CHECKED, quote.snapshot, quote.sentence);
    return emitCatalog(send, query, reply, started, `usps:${quote.id}`, stamp, `${quote.snapshot}\n${quote.sentence}`);
  }
  if (chainAsk(query)) {
    const quote = chainQuote(query);
    if (quote) {
      const reply: PriceReply = {
        product: quote.name,
        plan: quote.plan,
        hero: quote.hero,
        caption: quote.sentence,
        url: quote.url,
        source: 'federalregister.gov',
        ecfr: quote.ecfr,
      };
      const stamp = catalogStamp(quote.url, CHAIN_CHECKED, quote.sentence, quote.sentence);
      return emitCatalog(send, query, reply, started, `rule:${quote.id}`, stamp, quote.sentence);
    }
  }
  if (deskAsk(query)) {
    const quote = deskQuote(query);
    if (quote) {
      const reply: PriceReply = {
        product: quote.name,
        plan: quote.plan,
        hero: quote.hero,
        caption: quote.sentence,
        url: quote.url,
        source: 'federalregister.gov',
      };
      const stamp = catalogStamp(quote.url, DESK_CHECKED, quote.sentence, quote.sentence);
      return emitCatalog(send, query, reply, started, `desk:${quote.id}`, stamp, quote.sentence);
    }
  }
  if (freshAsk(query)) {
    const quote = freshQuote(query);
    const reply: PriceReply = quote
      ? {
          product: quote.name,
          plan: quote.plan,
          hero: quote.hero,
          caption: quote.sentence,
          url: quote.url,
          source: 'federalregister.gov',
        }
      : {
          product: '2027',
          plan: '',
          caption: '',
          missing: freshMissing(),
          url: 'https://www.federalregister.gov/',
          source: 'federalregister.gov',
        };
    if (!quote) {
      const shown = await groundReply(reply);
      emitPrice(send, query, shown);
      finish(send, shown, started, false);
      return true;
    }
    const stamp = catalogStamp(quote.url, FRESH_CHECKED, quote.sentence, quote.sentence);
    return emitCatalog(send, query, reply, started, `fresh:${quote.id}`, stamp, quote.sentence);
  }
  if (shipByAsk(query)) {
    const answer = shipByAnswer(query);
    const reply: PriceReply = {
      product: 'USPS',
      plan: 'Holiday ship-by',
      caption: answer,
      url: SHIP_BY_PAGE,
      source: SHIP_BY_PAGE,
      heading: query.trim(),
    };
    const stamp = catalogStamp(SHIP_BY_PAGE, SHIP_BY_CHECKED, SHIP_BY_QUOTE, answer);
    return emitCatalog(send, query, reply, started, `shipby:${shipByService(query) ?? 'christmas'}`, stamp, SHIP_BY_QUOTE);
  }
  if (postageAsk(query)) {
    const quote = postageQuote(query);
    const reply: PriceReply = quote
      ? {
          product: 'Postage',
          plan: quote.plan,
          hero: quote.hero,
          caption: quote.sentence,
          url: quote.url,
          source: new URL(quote.url).host.replace(/^www\./, ''),
        }
      : {
          product: 'Postage',
          plan: '',
          caption: '',
          missing: postageMissing(query),
          url: HOLIDAY_PAGE,
          source: 'pe.usps.com',
        };
    emitPrice(send, query, reply);
    finish(send, reply, started, false);
    return true;
  }
  if (planAsk(query)) {
    const quote = planQuote(query);
    if (quote) {
      const reply: PriceReply = {
        product: quote.name,
        plan: quote.plan,
        hero: quote.hero,
        caption: quote.sentence,
        url: quote.url,
        source: new URL(quote.url).host.replace(/^www\./, ''),
      };
      const stamp = catalogStamp(quote.url, PLAN_CHECKED, quote.snapshot, quote.sentence);
      return emitCatalog(send, query, reply, started, `plan:${quote.id}`, stamp, quote.snapshot);
    }
  }
  if (registrarAsk(query)) {
    const quote = registrarQuote(query);
    const reply: PriceReply = quote
      ? {
          product: `.${quote.tld}`,
          plan: quote.plan,
          hero: groupedMoney(quote.heroCents / 100),
          caption: quote.sentence,
          url: quote.url,
          source: quote.url.includes('porkbun.com') ? 'porkbun.com' : 'namecheap.com',
        }
      : {
          product: 'Namecheap',
          plan: '',
          caption: '',
          missing: registrarMissing(query),
          url: NAMECHEAP_DOMAINS,
          source: 'namecheap.com',
        };
    emitPrice(send, query, reply);
    finish(send, reply, started, false);
    return true;
  }
  if (compareAsk(query)) {
    const quote = compareQuote(query);
    const reply: PriceReply = quote
      ? {
          product: `.${quote.mode === 'gap' ? quote.left : (quote.cheaper ?? quote.left)}`,
          plan: quote.mode === 'gap' ? `${quote.leftTotal >= quote.rightTotal ? 'more' : 'less'} over ${quote.years} years` : `${quote.years} years`,
          hero: groupedMoney(compareHeroCents(quote) / 100),
          caption: compareSentence(quote),
          url: PORKBUN_URL,
          source: 'porkbun.com',
        }
      : {
          product: 'Porkbun',
          plan: '',
          caption: '',
          missing: compareMissing(query),
          url: PORKBUN_URL,
          source: 'porkbun.com',
        };
    emitPrice(send, query, reply);
    finish(send, reply, started, false);
    return true;
  }
  if (aiTermAsk(query)) {
    const quote = aiTermQuote(query);
    const reply: PriceReply = quote && quote.kind !== 'unstated'
      ? {
          product: '.ai',
          plan: quote.kind === 'minimum' ? '2 years' : 'transfer',
          hero: groupedMoney(quote.cents / 100),
          caption: aiTermSentence(quote),
          url: AI_PAGE,
          source: 'porkbun.com',
        }
      : {
          product: 'Porkbun',
          plan: '',
          caption: '',
          missing: quote ? aiTermSentence(quote) : aiTermMissing(query),
          url: AI_PAGE,
          source: 'porkbun.com',
        };
    emitPrice(send, query, reply);
    finish(send, reply, started, false);
    return true;
  }
  if (domainAsk(query)) {
    const quote = domainQuote(query);
    const reply: PriceReply = quote
      ? {
          product: `.${quote.tld}`,
          plan: quote.role === 'total' ? `${quote.years} years` : quote.role,
          hero: groupedMoney(quote.cents / 100),
          caption: domainSentence(quote),
          url: 'https://porkbun.com/products/domains',
          source: 'porkbun.com',
        }
      : {
          product: 'Porkbun',
          plan: '',
          caption: '',
          missing: domainMissing(query),
          url: 'https://porkbun.com/products/domains',
          source: 'porkbun.com',
        };
    emitPrice(send, query, reply);
    finish(send, reply, started, false);
    return true;
  }
  if (!mayBeVendorPrice(query)) return false;
  const pages = await pagesForQuery(env, query);
  const team = seatPriceReply(query, pages);
  if (seatAsk(query)) {
    const reply = team ?? seatUnstated(query, pages);
    emitPrice(send, query, reply);
    finish(send, reply, started, false);
    return true;
  }
  let stored = priceReply(query, pages);
  const vendor = vendorsNamed(query)[0];
  const canRead = Boolean(vendor && vendor.quote !== false);
  const refresh = Boolean(canRead && vendor && needsSplitRefresh(vendor.id, pages, stored?.product ?? vendor.names[0] ?? ''));
  const reread = Boolean(canRead && vendor && (!stored?.hero || planLeftOut(query, vendor, stored) || monthlyOnlyYearlyAsk(query, pages, stored)));
  if (reread && vendor) {
    try {
      await refreshVendor(env, vendor);
      const again = priceReply(query, await pagesForQuery(env, query));
      stored = preferStoredPrice(query, stored, again);
    } catch {
      stored = stored;
    }
  }
  if ((stored?.hero || stored?.missing) && stored) {
    const shown = stored.missing ? stored : applySource(stored, stored.proof ?? '');
    emitPrice(send, query, shown);
    finish(send, shown, started, refresh);
    if (refresh && vendor) {
      const job = refreshVendor(env, vendor).catch(() => undefined);
      if (waitUntil) waitUntil(job);
    }
    return true;
  }
  if (!canRead || !vendor) return false;
  try {
    await refreshVendor(env, vendor);
  } catch {
    return false;
  }
  const reply = priceReply(query, await pagesForQuery(env, query));
  if (!reply || (!reply.missing && !reply.hero)) return false;
  const shown = reply.missing ? reply : applySource(reply, reply.proof ?? '');
  emitPrice(send, query, shown);
  finish(send, shown, started, false);
  return true;
}

/**
 * A yearly ask against a monthly-only stored row has not been checked against the page.
 * A yearly-default page stores that dollar as the annual price after the re-read.
 */
function monthlyOnlyYearlyAsk(query: string, pages: readonly PricePage[], stored: PriceReply | undefined): boolean {
  if (!stored?.hero || !stored.plan) return false;
  if (!/\b(?:yearly|annually|annual)\b/i.test(query)) return false;
  const base = stored.plan.replace(/\s+annual$/i, '').toLowerCase();
  const product = stored.product.toLowerCase();
  const mine = pages.filter((page) => page.product.toLowerCase() === product);
  const hasAnnual = mine.some((page) => page.plan.toLowerCase() === `${base} annual`);
  const hasMonthly = mine.some((page) => page.plan.toLowerCase() === base && page.plan.toLowerCase() !== `${base} annual`);
  return hasMonthly && !hasAnnual;
}

/** A capitalized word in the question that the chosen plan does not contain. The product name is not one. */
function planLeftOut(query: string, vendor: ReturnType<typeof vendorsNamed>[number], reply: PriceReply): string | undefined {
  if (!reply.hero) return reply.missing ? reply.plan : 'price';
  let rest = query;
  for (const name of [...vendor.names].sort((a, b) => b.length - a.length)) {
    rest = rest.replace(new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), ' ');
  }
  const shown = displayPlan({ product: reply.product, plan: reply.plan, vendorUrl: reply.url, checked: '', slugs: [] });
  const covered = new Set(`${shortName(reply.plan)} ${shown}`.toLowerCase().split(/[^a-z0-9+]+/));
  const unknown = [...rest.matchAll(/\b[A-Z][A-Za-z0-9+]{2,}\b/g)].map((match) => match[0]!).find((word) => {
    const lower = word.toLowerCase();
    return !STOP.has(lower) && !covered.has(lower);
  });
  return unknown;
}

function hostLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}
