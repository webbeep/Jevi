/**
 * A second figure the vendor page states next to the price.
 * A promo is never stored as the regular price. A fee is never stored as the plan price.
 */

import type { PricePage } from '../shared/pricePage';
import { priceSlug } from '../shared/pricePage';

export function plainText(raw: string): string {
  return raw
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** True when this dollar only shows up as a fee, not as a plan price. */
export function isFeeAmount(raw: string, amount: number): boolean {
  const text = plainText(raw);
  const forms = amountForms(amount);
  let hits = 0;
  let fees = 0;
  for (const form of forms) {
    const re = new RegExp(`\\$\\s?${form.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!\\d)`, 'gi');
    for (const match of text.matchAll(re)) {
      hits += 1;
      const window = text.slice(Math.max(0, (match.index ?? 0) - 80), (match.index ?? 0) + match[0].length + 48);
      if (/early termination fee|onboarding[^. ]{0,24}fee|fee of/i.test(window)) fees += 1;
    }
  }
  return hits > 0 && fees === hits;
}

function amountForms(amount: number): string[] {
  const rounded = Math.round(amount * 100) / 100;
  const forms = new Set<string>([String(rounded), rounded.toFixed(2)]);
  if (Number.isInteger(rounded)) forms.add(String(rounded));
  const grouped = rounded.toLocaleString('en-US', { maximumFractionDigits: 2 });
  forms.add(grouped);
  return [...forms];
}

export interface YearlyRegular {
  plan: string;
  /** The price the page charges, billed yearly. */
  charged: number;
  /** The price the page calls regular. */
  regular: number;
}

/** "Core $9 Regular price $12 user / mo · billed yearly". Both figures are yearly. */
export function yearlyRegulars(raw: string): YearlyRegular[] {
  const text = plainText(raw);
  const out: YearlyRegular[] = [];
  const seen = new Set<string>();
  const re = /\$\s?(\d+(?:\.\d{2})?)\s+Regular price\s+\$\s?(\d+(?:\.\d{2})?)\s+user\s*\/\s*mo(?:nth)?\s*·\s*billed yearly/g;
  for (const match of text.matchAll(re)) {
    const before = text.slice(Math.max(0, (match.index ?? 0) - 160), match.index ?? 0);
    const plan = /\bMax\b/i.test(before) ? 'Max' : /\bBusiness\b/.test(before) ? 'Business' : /\bCore\b/.test(before) ? 'Core' : '';
    const charged = Number(match[1]);
    const regular = Number(match[2]);
    if (!plan || seen.has(plan.toLowerCase()) || !(charged > 0) || !(regular > 0) || charged === regular) continue;
    seen.add(plan.toLowerCase());
    out.push({ plan, charged, regular });
  }
  return out;
}

export interface SurferSplit {
  plan: string;
  regular: number;
  cyber: number;
  firstYear: number;
}

/** "Standard Regular price $119 /mo Cyber Week price $83.16 99 USD per month first year Billed yearly". */
export function surferSplits(raw: string): SurferSplit[] {
  const text = plainText(raw);
  const out: SurferSplit[] = [];
  const seen = new Set<string>();
  const re = /\b(AI Search Analytics|Peace of Mind|Standard|Pro)\s+Regular price\s+\$(\d+(?:\.\d{2})?)\s*\/\s*mo\s+Cyber Week price\s+\$(\d+(?:\.\d{2})?)\s+(\d+(?:\.\d{2})?)\s+USD per month first year\s+Billed yearly/g;
  for (const match of text.matchAll(re)) {
    const plan = match[1]!.trim();
    const key = plan.toLowerCase();
    if (!plan || seen.has(key)) continue;
    const regular = Number(match[2]);
    const cyber = Number(match[3]);
    const firstYear = Number(match[4]);
    if (!(regular > 0) || !(cyber > 0) || !(firstYear > 0)) continue;
    seen.add(key);
    out.push({ plan, regular, cyber, firstYear });
  }
  return out;
}

export interface CreditPromo {
  plan: string;
  base: number;
  promo: number;
  until: string;
}

const CREDIT_PLANS = ['Starter', 'Pro Trainer', 'Learning Center'] as const;

/** "300 3,000 AI credits /month 10x until Dec 31" and a Dec 2026 line on the same page. */
export function creditPromos(raw: string): CreditPromo[] {
  const text = plainText(raw);
  if (!/10x until Dec 31/i.test(text)) return [];
  const until = /dec 2026|till dec 2026/i.test(text) ? '2026-12-31' : '';
  if (!until) return [];
  const found = new Map<string, CreditPromo>();
  const re = /(\d{1,3}(?:,\d{3})+|\d+)\s+(\d{1,3}(?:,\d{3})+|\d+)\s+AI credits\s*\/\s*month\s+10x until Dec 31/gi;
  let index = 0;
  for (const match of text.matchAll(re)) {
    const plan = CREDIT_PLANS[index];
    index += 1;
    if (!plan || found.has(plan)) continue;
    const base = Number(match[1]!.replace(/,/g, ''));
    const promo = Number(match[2]!.replace(/,/g, ''));
    if (!(base > 0) || !(promo > base)) continue;
    found.set(plan, { plan, base, promo, until });
  }
  return [...found.values()];
}

export interface StruckPrice {
  plan: string;
  current: number;
  struck: number;
  each?: string;
  note?: string;
}

/** Dropbox shows a struck price beside the current monthly price, in plan order. */
export function dropboxStruck(raw: string): StruckPrice[] {
  const names = ['Plus', 'Standard', 'Advanced'];
  const re = /data-testid="strikethrough_price_test_id">\$(\d+(?:\.\d{2})?)<\/s>\s*(?:<[^>]+>\s*)*<span[^>]*data-testid="price_test_id"[^>]*>\$(\d+(?:\.\d{2})?)\s*\/\s*(user\s*\/\s*)?month/gi;
  const pairs: { struck: number; current: number; each?: string }[] = [];
  for (const match of raw.matchAll(re)) {
    const struck = Number(match[1]);
    const current = Number(match[2]);
    if (!(struck > 0) || !(current > 0) || struck === current) continue;
    pairs.push({ struck, current, each: match[3] ? 'user' : undefined });
  }
  if (pairs.length < names.length) return [];
  const text = plainText(raw);
  const note = /3 free months/i.test(text) && /offer ends december 8/i.test(text)
    ? 'An annual plan includes 3 free months. The offer ends December 8.'
    : undefined;
  return names.map((plan, index) => ({
    plan,
    current: pairs[index]!.current,
    struck: pairs[index]!.struck,
    each: pairs[index]!.each,
    note,
  }));
}

interface HubTerm {
  monthlyPrice?: string;
  listPrice?: { monthlyPrice?: string };
}

interface HubProduct {
  purchaseOptions?: { MONTHLY?: HubTerm; ANNUAL?: HubTerm };
  requiredOnboarding?: unknown;
}

export interface HubPayload {
  pricing?: Record<string, HubProduct>;
  banners?: { description?: string }[];
}

function money(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : undefined;
}

/** Prices from the public payload the HubSpot pricing page renders. Onboarding fees are not plans. */
export function hubspotSplits(payload: HubPayload): { plan: string; monthly?: number; yearly?: number; list?: number; each: string; line?: string }[] {
  const out: { plan: string; monthly?: number; yearly?: number; list?: number; each: string; line?: string }[] = [];
  const pricing = payload.pricing ?? {};
  const starter = pricing['crm-suite-starter-bundle'];
  const professional = pricing['sales-hub-professional'];
  const enterprise = pricing['sales-hub-enterprise'];
  const take = (plan: string, product: HubProduct | undefined) => {
    if (!product?.purchaseOptions) return;
    const month = money(product.purchaseOptions.MONTHLY?.monthlyPrice);
    const year = money(product.purchaseOptions.ANNUAL?.monthlyPrice);
    const list = money(product.purchaseOptions.ANNUAL?.listPrice?.monthlyPrice) ?? money(product.purchaseOptions.MONTHLY?.listPrice?.monthlyPrice);
    const split = list !== undefined && ((month !== undefined && list !== month) || (year !== undefined && list !== year));
    if (month === undefined && year === undefined) return;
    out.push({ plan, monthly: month, yearly: year, list: split ? list : undefined, each: 'seat' });
  };
  take('Starter', starter);
  take('Professional', professional);
  take('Enterprise', enterprise);
  for (const banner of payload.banners ?? []) {
    const description = banner.description ?? '';
    const match = description.match(/Revenue Hub Professional for \$(\d+(?:\.\d{2})?)\/mo\/seat \(was \$(\d+(?:\.\d{2})?)\/mo\/seat\) or Enterprise for \$(\d+(?:\.\d{2})?)\/mo\/seat \(was \$(\d+(?:\.\d{2})?)\/mo\/seat\) when billed annually/i);
    if (!match) continue;
    const who = /new sales hub and revenue hub customers only/i.test(description) ? ' New Sales Hub and Revenue Hub customers only.' : '';
    out.push({
      plan: 'Revenue Hub Professional',
      yearly: Number(match[1]),
      list: Number(match[2]),
      each: 'seat',
      line: `The page lists a previous price of $${match[2]}/seat/month.${who}`,
    });
    out.push({
      plan: 'Revenue Hub Enterprise',
      yearly: Number(match[3]),
      list: Number(match[4]),
      each: 'seat',
      line: `The page lists a previous price of $${match[4]}/seat/month.${who}`,
    });
  }
  return out;
}

function pushLine(page: PricePage, line: string): void {
  const lines = page.extra ?? [];
  if (!lines.includes(line)) page.extra = [...lines, line];
}

function findPage(pages: PricePage[], plan: string, yearly: boolean): PricePage | undefined {
  const name = plan.toLowerCase();
  return pages.find((page) => {
    const base = page.plan.replace(/\s+annual$/i, '').toLowerCase();
    const isYearly = /\bannual\b/i.test(page.plan);
    return base === name && isYearly === yearly;
  });
}

export interface SlackOffer {
  plan: string;
  /** The crossed-out monthly price. */
  struck: number;
  /** The monthly price shown beside it. */
  current: number;
  /** The monthly amount when paying annually. */
  annual: number;
}

/** "Pro 50% off for 3 months* $8.75 $4.38 USD per user / month, when paying monthly $7.25 ... annually". */
export function slackOffers(raw: string): SlackOffer[] {
  const text = plainText(raw);
  const out: SlackOffer[] = [];
  const seen = new Set<string>();
  const re = /(?<!\w)(Pro|Business\+)(?!\w)[\s\S]{0,180}?50% off for 3 months\*\s+\$(\d+(?:\.\d{2})?)\s+\$(\d+(?:\.\d{2})?)\s+USD per user\s*\/\s*month, when paying monthly\s+\$(\d+(?:\.\d{2})?)\s+USD per user\s*\/\s*month, when paying annually/g;
  for (const match of text.matchAll(re)) {
    const plan = match[1]!;
    if (seen.has(plan)) continue;
    const struck = Number(match[2]);
    const current = Number(match[3]);
    const annual = Number(match[4]);
    if (!(struck > current) || !(current > 0) || !(annual > 0)) continue;
    seen.add(plan);
    out.push({ plan, struck, current, annual });
  }
  return out;
}

export interface KlaviyoIntro {
  plan: string;
  monthly: number;
  firstMonth: number;
  profiles: number;
}

/** The Marketing plan shows $25 beside a first month of $1. The $1 is not the ongoing price. */
export function klaviyoIntro(raw: string): KlaviyoIntro | undefined {
  const text = plainText(raw);
  const offer = text.match(/first month of an eligible Klaviyo Marketing Plan for just \$(\d+(?:\.\d{2})?)\s*,\s*for up to ([\d,]+) active profiles/i);
  const pair = text.match(/\$(\d+(?:\.\d{2})?)\s+\$(\d+(?:\.\d{2})?)\s*\/\s*month/);
  if (!offer || !pair) return undefined;
  const firstMonth = Number(offer[1]);
  const shown = [Number(pair[1]), Number(pair[2])];
  if (!shown.includes(firstMonth)) return undefined;
  const monthly = shown.find((amount) => amount !== firstMonth);
  const profiles = Number(offer[2]!.replace(/,/g, ''));
  if (monthly === undefined || !(monthly > firstMonth) || !(profiles > 0)) return undefined;
  return { plan: 'Marketing', monthly, firstMonth, profiles };
}

/** Attach promo, first-year, list, and credit lines. Does not turn a fee into a plan price. */
function learnworldsRates(raw: string): { plan: string; yearly: number; monthly: number }[] {
  const text = plainText(raw);
  const specs: [string, RegExp][] = [
    ['Starter', /STARTER\s+(\d+)\s*\/month,\s*billed annually[\s\S]{0,140}?(\d+)\s*\/month/],
    ['Pro Trainer', /PRO TRAINER\s+(\d+)\s*\/month,\s*billed annually[\s\S]{0,180}?(\d+)\s*\/month/],
    ['Learning Center', /LEARNING CENTER\s+(\d+)\s*\/month,\s*billed annually[\s\S]{0,180}?(\d+)\s*\/month/],
  ];
  const out: { plan: string; yearly: number; monthly: number }[] = [];
  for (const [plan, re] of specs) {
    const match = text.match(re);
    if (!match) continue;
    out.push({ plan, yearly: Number(match[1]), monthly: Number(match[2]) });
  }
  return out;
}

export function annotateSplits(pages: PricePage[], raw: string, product: string, vendorUrl: string, checked: string): PricePage[] {
  const next = pages.filter((page) => !isFeeAmount(raw, page.amount) || /fee/i.test(page.plan));
  const add = (plan: string, amount: number, yearly: boolean, each?: string) => {
    const name = yearly ? `${plan} annual` : plan;
    const slug = priceSlug(product, name);
    if (!slug || next.some((page) => page.slug === slug)) return;
    next.push({ slug, product, plan: name, amount, period: 'month', vendorUrl, checked, each });
  };
  for (const row of surferSplits(raw)) {
    add(row.plan, row.regular, true);
    const page = findPage(next, row.plan, true);
    if (!page) continue;
    page.amount = row.regular;
    pushLine(page, `The first year is $${row.firstYear % 1 ? row.firstYear.toFixed(2) : row.firstYear}/month.`);
    pushLine(page, `Cyber Week is $${row.cyber % 1 ? row.cyber.toFixed(2) : row.cyber}/month.`);
  }
  for (const row of yearlyRegulars(raw)) {
    add(row.plan, row.charged, true, 'user');
    const page = findPage(next, row.plan, true);
    if (!page) continue;
    page.amount = row.charged;
    page.each = 'user';
    pushLine(page, `The regular price is $${row.regular}/user/month billed yearly.`);
    const monthly = next.find((item) => item.plan.toLowerCase() === row.plan.toLowerCase() && item.amount === row.regular);
    if (monthly && !/\bannual\b/i.test(monthly.plan)) {
      const index = next.indexOf(monthly);
      if (index >= 0) next.splice(index, 1);
    }
  }
  for (const row of learnworldsRates(raw)) {
    add(row.plan, row.monthly, false);
    add(row.plan, row.yearly, true);
    const monthly = findPage(next, row.plan, false);
    const yearly = findPage(next, row.plan, true);
    if (monthly) monthly.amount = row.monthly;
    if (yearly) yearly.amount = row.yearly;
  }
  for (const row of creditPromos(raw)) {
    const line = `AI credits are ${row.base.toLocaleString('en-US')} per month, and ${row.promo.toLocaleString('en-US')} per month until Dec 31, 2026.`;
    for (const yearly of [false, true]) {
      const page = findPage(next, row.plan, yearly);
      if (page) pushLine(page, line);
    }
  }
  const keap = /keap/i.test(product)
    ? plainText(raw).match(/Starting at \$\s?(\d+(?:,\d{3})*(?:\.\d{2})?)\s*\/\s*mo\s*\(Billed at \$\s?(\d+(?:,\d{3})*(?:\.\d{2})?)\s*\/\s*year\)/i)
    : null;
  if (keap) {
    const monthly = Number(keap[1]!.replace(/,/g, ''));
    const yearly = Number(keap[2]!.replace(/,/g, ''));
    add('starting', monthly, false);
    add('starting', yearly, true);
    const monthPage = findPage(next, 'starting', false);
    const yearPage = findPage(next, 'starting', true);
    if (monthPage) monthPage.amount = monthly;
    if (yearPage) {
      yearPage.amount = yearly;
      yearPage.period = 'year';
    }
  }
  const fee = plainText(raw).match(/\$\s?(\d+(?:,\d{3})*(?:\.\d{2})?)\s+early termination fee/i);
  if (fee) {
    const host = next.find((page) => /start/i.test(page.plan)) ?? next[0];
    if (host) pushLine(host, `$${fee[1]} is an early termination fee, not the plan price.`);
  }
  for (const row of dropboxStruck(raw)) {
    add(row.plan, row.current, false, row.each);
    const page = findPage(next, row.plan, false);
    if (!page) continue;
    page.amount = row.current;
    if (row.each) page.each = row.each;
    const unit = row.each ? `/${row.each}` : '';
    pushLine(page, `The struck-through price is $${row.struck % 1 ? row.struck.toFixed(2) : row.struck}${unit}/month.`);
    if (row.note) pushLine(page, row.note);
  }
  const slackNote = /within the first 7 days of creating your team/i.test(plainText(raw))
    ? 'The page states 50% off for the first 3 months when the plan is bought online within 7 days of creating a team.'
    : 'The page states 50% off for the first 3 months.';
  for (const row of slackOffers(raw)) {
    add(row.plan, row.current, false, 'user');
    add(row.plan, row.annual, true, 'user');
    const monthly = findPage(next, row.plan, false);
    const yearly = findPage(next, row.plan, true);
    if (monthly) {
      monthly.amount = row.current;
      monthly.each = 'user';
    }
    if (yearly) {
      yearly.amount = row.annual;
      yearly.each = 'user';
    }
    const struck = `The struck-through price is $${row.struck % 1 ? row.struck.toFixed(2) : row.struck}/user/month.`;
    if (monthly) pushLine(monthly, struck);
    if (yearly) pushLine(yearly, struck);
    if (monthly) pushLine(monthly, slackNote);
    if (yearly) pushLine(yearly, slackNote);
  }
  const intro = klaviyoIntro(raw);
  if (intro) {
    add(intro.plan, intro.monthly, false);
    const page = findPage(next, intro.plan, false);
    if (page) {
      page.amount = intro.monthly;
      pushLine(page, `The first month is $${intro.firstMonth % 1 ? intro.firstMonth.toFixed(2) : intro.firstMonth}, for up to ${intro.profiles.toLocaleString('en-US')} active profiles.`);
    }
  }
  return next;
}

export function hubspotPages(payload: HubPayload, vendorUrl: string, checked: string): PricePage[] {
  const pages: PricePage[] = [];
  for (const row of hubspotSplits(payload)) {
    const lines: string[] = [];
    if (row.list !== undefined && !row.line) lines.push(`The list price is $${row.list}/seat/month.`);
    if (row.line) lines.push(row.line.trim());
    const extra = lines.length ? lines : undefined;
    if (row.monthly !== undefined && row.yearly === undefined) {
      const slug = priceSlug('HubSpot', row.plan);
      if (!slug) continue;
      pages.push({ slug, product: 'HubSpot', plan: row.plan, amount: row.monthly, period: 'month', vendorUrl, checked, each: row.each, extra });
      continue;
    }
    if (row.monthly !== undefined) {
      const slug = priceSlug('HubSpot', row.plan);
      if (slug) pages.push({ slug, product: 'HubSpot', plan: row.plan, amount: row.monthly, period: 'month', vendorUrl, checked, each: row.each, extra });
    }
    if (row.yearly !== undefined) {
      const slug = priceSlug('HubSpot', `${row.plan} annual`);
      if (slug) pages.push({ slug, product: 'HubSpot', plan: `${row.plan} annual`, amount: row.yearly, period: 'month', vendorUrl, checked, each: row.each, extra });
    }
  }
  return pages;
}
