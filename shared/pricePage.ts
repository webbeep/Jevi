/**
 * A price a vendor page states. The number is kept only when that page shows it.
 */

export type PricePeriod = 'month' | 'year' | 'once';

export interface PricePage {
  slug: string;
  product: string;
  plan: string;
  amount: number;
  period: PricePeriod;
  vendorUrl: string;
  checked: string;
  /** Day the vendor's own page said the plans changed, when that day is inside 90 days. */
  changed?: string;
  /** seat or user, when the figure is not a flat price. */
  each?: string;
  /** Other figures the same page states: first year, list price, a promo, a credit offer. */
  extra?: string[];
  /** A short slice of the vendor page that contains this amount. */
  quote?: string;
  /** Issuer annual-fee labels. Absent on a software price. */
  card?: CardFeeMeta;
}

/** Annual-fee labels from the issuer page. An add-on is not the primary fee. */
export interface CardFeeMeta {
  /** Introductory annual fee, when the issuer states one beside the regular fee. */
  intro?: number;
  /** "for the first year" or the issuer's own basis. */
  introBasis?: string;
  /** The issuer calls this the Basic Card fee. */
  basic?: boolean;
  /** Authorized-user or additional-card fees. Not Offer.price. */
  addons?: { amount: number; label: string }[];
  /** A fee the issuer states without a second dollar, such as no fee for a companion card. */
  notes?: string[];
  /** The issuer's close sentence, including the date they stated. */
  closed?: string;
  /** The issuer did not state a dollar. The amount column is not the fee. */
  unpriced?: boolean;
  /** Foreign-transaction fee from the pricing disclosure. Not an offer price. */
  foreign?: { phrase: string; url: string };
  /** Purchase, cash advance, and penalty APRs from the pricing disclosure. Not an offer price. */
  apr?: AprRoles;
}

/** APR roles from one pricing disclosure. A cash-advance figure is never a purchase figure. */
export interface AprRoles {
  url: string;
  /** 0% when the purchase row states an intro APR. */
  purchaseIntroRate?: string;
  /** Months the purchase intro lasts, when that row states a length. */
  purchaseIntroMonths?: number;
  /** The purchase row states a range and no intro APR. */
  purchaseIntroNone: boolean;
  purchaseMin: string;
  purchaseMax: string;
  cashAdvance: string;
  /** The cash-advance row states one APR and no intro APR. */
  cashAdvanceIntroNone: boolean;
  /** Penalty APR ceiling, labeled Penalty, when the disclosure states one. */
  penaltyUpTo?: string;
}

export function priceSlug(product: string, plan: string): string {
  const slug = `${product} ${plan}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 72);
  return slug.length >= 4 ? slug : '';
}

/** Question titles, deal roundups, and "Price price" rows are answers, not price pages. */
const JUNK_SLUG = /(?:^|-)(?:best|how|why|what|which|vs|versus|deals|deal|release|guide|review)(?:-|$)|price-price|(?:^|-)price(?:-|$)/;

export function junkSlug(slug: string): boolean {
  return JUNK_SLUG.test(slug);
}

export function questionTitle(title: string): boolean {
  return /\b(best|how|why|what|which|vs\.?|versus|deals|release|guide)\b/i.test(title);
}

/** product + plan + billing period. Annual is part of the plan name or the slug, not a second monthly price. */
export function priceKey(page: Pick<PricePage, 'product' | 'plan' | 'period' | 'slug'>): string {
  const annual = /\bannual\b/i.test(page.plan) || page.slug.endsWith('-annual');
  const plan = page.plan.toLowerCase().replace(/\s+annual$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const product = page.product.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const period = annual ? 'annual' : page.period;
  return `${product}:${plan}:${period}`;
}

/** One page per key. Two different dollars for one key are both dropped. */
export function settlePrices(pages: readonly PricePage[]): PricePage[] {
  const amounts = new Map<string, Set<number>>();
  for (const page of pages) {
    if (junkSlug(page.slug) || questionTitle(page.product) || questionTitle(page.plan)) continue;
    const key = priceKey(page);
    const set = amounts.get(key) ?? new Set<number>();
    set.add(Math.round(page.amount * 100));
    amounts.set(key, set);
  }
  const seen = new Set<string>();
  const out: PricePage[] = [];
  for (const page of pages) {
    if (junkSlug(page.slug) || questionTitle(page.product) || questionTitle(page.plan)) continue;
    const set = amounts.get(priceKey(page));
    if (!set || set.size !== 1 || seen.has(priceKey(page))) continue;
    seen.add(priceKey(page));
    out.push(page);
  }
  return out;
}

export function moneyText(amount: number): string {
  const rounded = Math.round(amount * 100) / 100;
  const body = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
  const [whole, frac] = body.split('.');
  const grouped = whole!.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return frac ? `$${grouped}.${frac}` : `$${grouped}`;
}

/** True when the vendor page text shows this dollar amount, not a longer number that merely starts with it. */
export function amountAppears(raw: string, amount: number): boolean {
  if (!Number.isFinite(amount) || amount < 0) return false;
  const text = raw.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const rounded = Math.round(amount * 100) / 100;
  const forms = new Set<string>();
  forms.add(String(rounded));
  forms.add(rounded.toFixed(2));
  if (Number.isInteger(rounded)) forms.add(rounded.toFixed(0));
  const grouped = moneyText(rounded).slice(1);
  forms.add(grouped);
  for (const form of forms) {
    const escaped = form.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`\\$\\s?${escaped}(?!\\d)`, 'i').test(text)) return true;
    if (new RegExp(`\\$\\s?${escaped}(?!\\d)`, 'i').test(raw)) return true;
  }
  return false;
}

export function pricePhrase(page: Pick<PricePage, 'amount' | 'period'>): string {
  const money = moneyText(page.amount);
  if (page.period === 'month') return `${money} / month`;
  if (page.period === 'year') return `${money} / year`;
  return money;
}

export function checkedLabel(iso: string): string {
  const day = iso.slice(0, 10);
  const date = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return day;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

export interface BillingView {
  product: string;
  plan: string;
  monthly?: number;
  /** Per-month price when the vendor bills yearly. Not a yearly total. */
  yearlyPerMonth?: number;
  /** A once-a-year total, such as an annual fee. */
  yearlyTotal?: number;
  once?: number;
  vendorUrl: string;
  checked: string;
  changed?: string;
  each?: string;
  extra?: string[];
  card?: CardFeeMeta;
  quotes?: string[];
  slugs: string[];
}

/** The plan name without a billing-period suffix. */
export function planBase(plan: string): string {
  return plan.replace(/\s+annual$/i, '').trim();
}

/** One view per product and plan. Monthly and yearly stay separate fields. */
export function billingViews(pages: readonly PricePage[]): BillingView[] {
  const groups = new Map<string, BillingView>();
  for (const page of pages) {
    const plan = planBase(page.plan);
    const key = `${page.product.toLowerCase()}|${plan.toLowerCase()}`;
    const view = groups.get(key) ?? {
      product: page.product,
      plan,
      vendorUrl: page.vendorUrl,
      checked: page.checked,
      slugs: [],
    };
    view.slugs.push(page.slug);
    if (page.checked > view.checked) view.checked = page.checked;
    if (page.changed && (!view.changed || page.changed > view.changed)) view.changed = page.changed;
    if (page.each) view.each = page.each;
    if (page.extra?.length) view.extra = [...new Set([...(view.extra ?? []), ...page.extra])];
    if (page.quote) view.quotes = [...new Set([...(view.quotes ?? []), page.quote])];
    if (page.card) view.card = page.card;
    const yearlyName = /\bannual\b/i.test(page.plan);
    if (yearlyName && page.period === 'month') view.yearlyPerMonth = page.amount;
    else if (page.period === 'month') view.monthly = page.amount;
    else if (page.period === 'year') view.yearlyTotal = page.amount;
    else view.once = page.amount;
    groups.set(key, view);
  }
  return [...groups.values()];
}

const RENAME_DATE = /(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+20\d{2}|\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+20\d{2}/i;

function titleName(sentence: string, pattern: RegExp): string | undefined {
  const name = sentence.match(pattern)?.[1]?.trim().replace(/[,:;]$/, '');
  if (!name || name.length < 2) return undefined;
  if (/^(January|February|March|April|May|June|July|August|September|October|November|December)$/i.test(name)) return undefined;
  return name;
}

/**
 * A plan rename the page states, with the date in that same sentence.
 * A rename with no date, or a date with no earlier name, is not a rename line.
 */
export function renameLine(plan: string, raw: string): string | undefined {
  const name = plan.replace(/\s+annual$/i, '').replace(/, billed (?:monthly|annually)$/i, '').trim();
  if (name.length < 2) return undefined;
  const text = raw.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const named = new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
  for (const sentence of text.split(/(?<=[.!?])\s+/)) {
    if (!named.test(sentence)) continue;
    if (!/\b(?:renamed|formerly|previously called|now called)\b/i.test(sentence)) continue;
    const date = sentence.match(RENAME_DATE)?.[0];
    if (!date) continue;
    const from = titleName(sentence, /\bformerly(?:\s+called)?\s+([A-Z][A-Za-z0-9+]*(?:\s+[A-Z][A-Za-z0-9+]*){0,3})/)
      ?? titleName(sentence, /\bpreviously called\s+([A-Z][A-Za-z0-9+]*(?:\s+[A-Z][A-Za-z0-9+]*){0,3})/)
      ?? titleName(sentence, /\brenamed\s+from\s+([A-Z][A-Za-z0-9+]*(?:\s+[A-Z][A-Za-z0-9+]*){0,3})/)
      ?? titleName(sentence, /\brenamed\s+([A-Z][A-Za-z0-9+]*(?:\s+[A-Z][A-Za-z0-9+]*){0,2})\s+to\b/)
      ?? titleName(sentence, /\b([A-Z][A-Za-z0-9+]*(?:\s+[A-Z][A-Za-z0-9+]*){0,2})\s+is now called\b/);
    if (!from || from.toLowerCase() === name.toLowerCase()) continue;
    return `renamed from ${from} on ${date}`;
  }
  return undefined;
}

/** One sentence a reader can quote without the rest of the page. */
function rate(amount: number, each: string | undefined): string {
  return each ? `${moneyText(amount)}/${each}/month` : `${moneyText(amount)}/month`;
}

export function planSentence(view: BillingView): string {
  const cardLine = cardFeeSentence(view);
  if (cardLine) return cardLine;
  const costs: string[] = [];
  if (view.monthly !== undefined) costs.push(`${rate(view.monthly, view.each)} billed monthly`);
  if (view.yearlyPerMonth !== undefined) costs.push(`${rate(view.yearlyPerMonth, view.each)} billed yearly`);
  else if (view.yearlyTotal !== undefined) costs.push(`${moneyText(view.yearlyTotal)} billed yearly`);
  if (view.once !== undefined && costs.length === 0) costs.push(moneyText(view.once));
  const name = `${view.product} ${view.plan}`.trim();
  const extras = view.extra ?? [];
  const fees = extras.filter((line) => FEE_LINE.test(line));
  const rest = extras.filter((line) => !FEE_LINE.test(line));
  const lead = costs.length ? `${name} costs ${costs.join(', ')}` : name;
  const continued = rest.map((line) => line.replace(/\.+$/, '').replace(/^The /, 'the '));
  const sentence = [lead, ...continued].join(', ');
  const feeText = fees.map((line) => line.replace(/\.+$/, '')).join('. ');
  const body = feeText ? `${sentence}. ${feeText}` : sentence;
  return `${body}, checked ${checkedLabel(view.checked)}`;
}

export function basisLines(view: BillingView): string[] {
  const lines: string[] = [];
  if (view.monthly !== undefined) lines.push(`billed monthly ${moneyText(view.monthly)}`);
  if (view.yearlyPerMonth !== undefined) lines.push(`billed yearly ${moneyText(view.yearlyPerMonth)}/mo`);
  if (view.yearlyTotal !== undefined) lines.push(`billed yearly ${moneyText(view.yearlyTotal)}`);
  if (view.once !== undefined && view.monthly === undefined && view.yearlyPerMonth === undefined && view.yearlyTotal === undefined) {
    lines.push(moneyText(view.once));
  }
  if (view.changed) lines.push(`plans changed ${checkedLabel(view.changed)}`);
  return lines;
}

const CHANGE_WORD = /takes effect|launches new plans|plans? (?:were |are )?chang(?:ed|ing)/i;
const MONTH_INDEX: Record<string, number> = {
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6,
  july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
};

/**
 * A date the vendor page states next to a pricing change, when that date is inside 90 days.
 * A date with no change words, or an older date, is not a change line.
 */
export function plansChangedOn(raw: string, now = new Date()): string | undefined {
  const text = raw.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const re = /(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),?\s+(20\d{2})/gi;
  let found: string | undefined;
  for (const match of text.matchAll(re)) {
    const at = match.index ?? 0;
    const window = text.slice(Math.max(0, at - 140), at + match[0].length + 140);
    if (!CHANGE_WORD.test(window)) continue;
    const month = MONTH_INDEX[match[1]!.toLowerCase()];
    const day = Number(match[2]);
    const year = Number(match[3]);
    if (!month || day < 1 || day > 31) continue;
    const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const when = Date.parse(`${iso}T00:00:00Z`);
    if (!Number.isFinite(when)) continue;
    const age = now.getTime() - when;
    if (age < 0 || age > 90 * 86400000) continue;
    if (!found || iso > found) found = iso;
  }
  return found;
}

/** The URL host is one of the vendor's own hosts. */
export function ownHost(url: string, hosts: readonly string[]): boolean {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '').toLowerCase();
    return hosts.some((item) => host === item || host.endsWith(`.${item}`));
  } catch {
    return false;
  }
}

/** "<Product> <plan>: $X / month — vendor page, checked <date>" */
export function heroLine(page: PricePage): string {
  return `${page.product} ${page.plan}: ${pricePhrase(page)} — vendor page, checked ${checkedLabel(page.checked)}`;
}

export function priceMarkdown(page: PricePage): string {
  return `# ${page.product} ${page.plan}\n\n${pricePhrase(page)}\n\nVendor: ${page.vendorUrl}\n\nChecked: ${page.checked.slice(0, 10)}\n`;
}

const SPLIT_WORD = /first 3 months|first year|first month|cyber week|regular price|list price|struck-through|previous price|holiday price|yearly total|yearly price|free months|early termination|offer ended|\bfee\b|\buntil\b/i;
const FEE_LINE = /early termination|\bonboarding\b|\bfee\b/i;
const CREDIT_LINE = /\bcredits?\b/i;
const MONTH_NAME = '(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)';
const MONTH_NUMBER: Record<string, number> = {
  january: 1, jan: 1, february: 2, feb: 2, march: 3, mar: 3, april: 4, apr: 4,
  may: 5, june: 6, jun: 6, july: 7, jul: 7, august: 8, aug: 8,
  september: 9, sep: 9, sept: 9, october: 10, oct: 10, november: 11, nov: 11, december: 12, dec: 12,
};

/** A full calendar date on a price line. A month and day with no year is not a date. A credit line is not a price. */
export function priceValidThrough(lines: readonly string[]): string | undefined {
  const re = new RegExp(`\\b(${MONTH_NAME})\\s+(\\d{1,2}),\\s+(20\\d{2})\\b`, 'i');
  for (const line of lines) {
    if (line.startsWith('card-') || CREDIT_LINE.test(line) || FEE_LINE.test(line)) continue;
    const match = line.match(re);
    if (!match) continue;
    const month = MONTH_NUMBER[match[1]!.toLowerCase()];
    const day = Number(match[2]);
    if (!month || day < 1 || day > 31) continue;
    return `${match[3]}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }
  return undefined;
}

export interface PriceOffer {
  name: string;
  price: string;
  validThrough?: string;
}

function offerPrice(amount: number): string {
  const rounded = Math.round(amount * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
}

/** The card's own annual fee. An authorized-user fee, a credit, and a close date are not offers. */
function cardOffers(view: BillingView): PriceOffer[] {
  const card = view.card;
  if (!card || card.unpriced) return [];
  const offers: PriceOffer[] = [];
  if (card.intro !== undefined) offers.push({ name: 'introductory annual fee', price: offerPrice(card.intro) });
  if (view.yearlyTotal !== undefined) offers.push({ name: 'annual fee', price: offerPrice(view.yearlyTotal) });
  return offers;
}

/** One sentence. Every labeled annual fee is in it, and a close date is not validThrough. */
export function cardFeeSentence(view: BillingView): string | undefined {
  const card = view.card;
  if (!card) return undefined;
  const checked = checkedLabel(view.checked);
  if (card.unpriced && card.closed) return `${card.closed}, checked ${checked}`;
  if (view.yearlyTotal === undefined) return undefined;
  const parts: string[] = [];
  if (card.intro !== undefined) {
    const basis = card.introBasis ?? 'for the first year';
    parts.push(`${moneyText(card.intro)} introductory annual fee ${basis}, then ${moneyText(view.yearlyTotal)} a year`);
  } else {
    parts.push(`${moneyText(view.yearlyTotal)} a year${card.basic ? ' for a Basic Card' : ''}`);
  }
  for (const addon of card.addons ?? []) parts.push(`${moneyText(addon.amount)} ${addon.label}`);
  for (const note of card.notes ?? []) parts.push(note);
  if (card.closed) parts.push(card.closed.replace(/\.$/, ''));
  const annual = `${view.product} annual fee is ${parts.join(', ')}, checked ${checked}`;
  const extra = [foreignSentence(view), aprSentence(view)].filter((line): line is string => Boolean(line));
  return extra.length ? `${annual}. ${extra.join(' ')}` : annual;
}

/** The foreign-transaction sentence. It is a fee, and it is not an offer price. */
export function foreignSentence(view: BillingView): string | undefined {
  const foreign = view.card?.foreign;
  if (!foreign || view.card?.unpriced) return undefined;
  return `Foreign transaction fee is ${foreign.phrase}, from ${foreign.url}, checked ${checkedLabel(view.checked)}.`;
}

const SIBLING_PRODUCTS: readonly (readonly string[])[] = [
  ['Chase Freedom Flex', 'Chase Freedom Unlimited', 'Chase Slate Credit Card'],
  ['Blue Cash Everyday', 'Blue Cash Preferred', 'American Express Gold Card', 'The Platinum Card'],
  ['Wells Fargo Active Cash'],
];

/** Purchase, cash advance, and penalty APR. Each role is named. It is not an offer price. */
export function aprSentence(view: BillingView): string | undefined {
  const apr = view.card?.apr;
  if (!apr || view.card?.unpriced) return undefined;
  const checked = checkedLabel(view.checked);
  const purchase = apr.purchaseIntroRate && apr.purchaseIntroMonths
    ? `Purchase APR is ${apr.purchaseIntroRate} intro for ${apr.purchaseIntroMonths} months, then ${apr.purchaseMin}% to ${apr.purchaseMax}%`
    : `Purchase APR is ${apr.purchaseMin}% to ${apr.purchaseMax}%, with no intro APR`;
  const cash = `Cash Advance APR is ${apr.cashAdvance}%${apr.cashAdvanceIntroNone ? ', with no intro APR' : ''}`;
  const penalty = apr.penaltyUpTo ? `Penalty APR is up to ${apr.penaltyUpTo}%` : undefined;
  const roles = [purchase, cash, penalty].filter((line): line is string => Boolean(line));
  return `${roles.join('. ')}, from ${apr.url}, checked ${checked}.`;
}

const INTRO_SIBLINGS = ['Chase Freedom Flex', 'Chase Freedom Unlimited', 'Chase Slate Credit Card'] as const;

/** Dated sentences when Chase purchase-intro lengths disagree. */
export function siblingIntroSentences(views: readonly BillingView[]): string[] {
  const rows = INTRO_SIBLINGS.flatMap((product) => {
    const view = views.find((item) => item.product === product);
    return view ? [view] : [];
  });
  const months = new Set(rows.flatMap((view) => {
    const value = view.card?.apr?.purchaseIntroMonths;
    return value === undefined ? [] : [value];
  }));
  if (months.size < 2) return [];
  return rows.flatMap((view) => {
    const apr = view.card?.apr;
    if (!apr?.purchaseIntroRate || !apr.purchaseIntroMonths) return [];
    return [`${view.product} purchase intro APR is ${apr.purchaseIntroRate} for ${apr.purchaseIntroMonths} months, from ${apr.url}, checked ${checkedLabel(view.checked)}.`];
  });
}

/** The asked APR role. Cash Advance is not labeled Purchase. */
export function aprHero(query: string, apr: AprRoles): { value: string; label: string } | undefined {
  const cash = /\bcash advance\b/i.test(query);
  const purchase = /\bpurchase\b/i.test(query);
  const penalty = /\bpenalty\b/i.test(query);
  const intro = /\bintro/i.test(query);
  const duration = /\b(?:how many months|how long|for how long|month duration|intro length)\b/i.test(query) || (/\bmonths?\b/i.test(query) && intro);
  const after = /\b(?:after|thereafter|then|post[- ]intro|variable|regular)\b/i.test(query);
  if (penalty && !cash && !purchase) {
    if (!apr.penaltyUpTo) return undefined;
    return { value: `Up to ${apr.penaltyUpTo}%`, label: 'Penalty APR' };
  }
  if (cash && !purchase) {
    if (intro && apr.cashAdvanceIntroNone) return { value: 'None', label: 'Cash Advance intro APR' };
    return { value: `${apr.cashAdvance}%`, label: 'Cash Advance APR' };
  }
  if (cash && purchase) return undefined;
  if (!purchase && !intro) return undefined;
  if (apr.purchaseIntroNone || (!apr.purchaseIntroMonths && !apr.purchaseIntroRate)) {
    if (intro && !after) return { value: 'None', label: 'Purchase intro APR' };
    return { value: `${apr.purchaseMin}% to ${apr.purchaseMax}%`, label: 'Purchase APR' };
  }
  if (duration && !after && apr.purchaseIntroMonths) return { value: `${apr.purchaseIntroMonths} months`, label: 'Purchase intro APR' };
  if (intro && !after && apr.purchaseIntroRate) return { value: apr.purchaseIntroRate, label: 'Purchase intro APR' };
  if (after) return { value: `${apr.purchaseMin}% to ${apr.purchaseMax}%`, label: 'Purchase APR' };
  if (apr.purchaseIntroRate && apr.purchaseIntroMonths) {
    return { value: `${apr.purchaseIntroRate} for ${apr.purchaseIntroMonths} months, then ${apr.purchaseMin}% to ${apr.purchaseMax}%`, label: 'Purchase APR' };
  }
  return { value: `${apr.purchaseMin}% to ${apr.purchaseMax}%`, label: 'Purchase APR' };
}

/** A title for an APR question. It never says only "APR". */
export function aprTitle(query: string): string {
  const cash = /\bcash advance\b/i.test(query);
  const purchase = /\bpurchase\b/i.test(query);
  if (/\bpenalty\b/i.test(query) && !cash && !purchase) return 'Penalty APR';
  if (cash && purchase) return 'purchase and cash advance APR';
  if (cash && /\bintro/i.test(query)) return 'Cash Advance intro APR';
  if (cash) return 'Cash Advance APR';
  if (/\bintro/i.test(query)) return 'Purchase intro APR';
  return 'Purchase APR';
}

/** Dated sentences for the foreign-transaction fees that differ inside a family. */
export function siblingForeignSentences(views: readonly BillingView[]): string[] {
  const lines: string[] = [];
  for (const group of SIBLING_PRODUCTS) {
    for (const product of group) {
      const view = views.find((item) => item.product === product);
      const foreign = view ? foreignSentence(view) : undefined;
      if (!view || !foreign) continue;
      lines.push(`${view.product} ${foreign[0]!.toLowerCase()}${foreign.slice(1)}`);
    }
  }
  return lines;
}

/** Every non-fee figure on the view. A fee is never an offer price. A card's own annual fee is. */
export function priceOffers(view: BillingView): PriceOffer[] {
  if (view.card) return cardOffers(view);
  if (FEE_LINE.test(view.plan)) return [];
  const end = priceValidThrough(view.extra ?? []);
  const offers: PriceOffer[] = [];
  const push = (name: string, amount: number) => {
    const price = offerPrice(amount);
    if (offers.some((offer) => offer.name === name && offer.price === price)) return;
    offers.push({ name, price, ...(end ? { validThrough: end } : {}) });
  };
  if (view.monthly !== undefined) push('billed monthly', view.monthly);
  if (view.yearlyPerMonth !== undefined) push('billed yearly', view.yearlyPerMonth);
  else if (view.yearlyTotal !== undefined) push('billed yearly', view.yearlyTotal);
  if (view.once !== undefined && offers.length === 0) push('once', view.once);
  for (const line of view.extra ?? []) {
    if (CREDIT_LINE.test(line) || FEE_LINE.test(line)) continue;
    const label = line.match(/first 3 months|first year|first month|cyber week|regular price|list price|struck-through price|previous price|holiday price|yearly total|yearly price/i)?.[0];
    const amount = line.match(/\$(\d+(?:,\d{3})*(?:\.\d{2})?)/);
    if (!label || !amount) continue;
    push(label, Number(amount[1]!.replace(/,/g, '')));
  }
  return offers;
}

/** True when the vendor page states a second figure, a promo, or a fee beside the plan price. */
export function isSplitView(view: BillingView): boolean {
  if (view.card) return false;
  return SPLIT_WORD.test((view.extra ?? []).join(' '));
}

export function splitViews(views: readonly BillingView[]): BillingView[] {
  return views.filter(isSplitView);
}

export function trapSlug(view: BillingView): string {
  return priceSlug(view.product, view.plan);
}

export function priceJsonLd(view: BillingView): string {
  const name = `${view.product} ${view.plan}`;
  const sentence = planSentence(view);
  const offers = priceOffers(view).map((offer) => ({
    '@type': 'Offer',
    name: offer.name,
    price: offer.price,
    priceCurrency: 'USD',
    url: view.vendorUrl,
    ...(offer.validThrough ? { validThrough: offer.validThrough } : {}),
  }));
  const product: Record<string, unknown> = { '@type': 'Product', name };
  if (offers.length) product.offers = offers;
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      product,
      {
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: `What does ${name} cost?`,
            acceptedAnswer: { '@type': 'Answer', text: sentence },
          },
        ],
      },
    ],
  };
  return JSON.stringify(graph);
}

function hostIs(host: string, name: string): boolean {
  return host === name || host.endsWith(`.${name}`);
}

/** A search or assistant host. The rest of the referrer is not kept. */
export function referrerClass(referrer: string | null): string | undefined {
  if (!referrer) return undefined;
  let host = '';
  try {
    host = new URL(referrer).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return undefined;
  }
  if (hostIs(host, 'gemini.google.com')) return 'gemini';
  if (hostIs(host, 'google.com')) return 'google';
  if (hostIs(host, 'bing.com')) return 'bing';
  if (hostIs(host, 'chatgpt.com')) return 'chatgpt';
  if (hostIs(host, 'perplexity.ai')) return 'perplexity';
  if (hostIs(host, 'claude.ai')) return 'claude';
  return undefined;
}

const CRAWLERS: { re: RegExp; name: string }[] = [
  { re: /OAI-SearchBot/i, name: 'oai-searchbot' },
  { re: /GPTBot/i, name: 'gptbot' },
  { re: /PerplexityBot/i, name: 'perplexitybot' },
  { re: /ClaudeBot/i, name: 'claudebot' },
  { re: /Googlebot/i, name: 'googlebot' },
  { re: /bingbot/i, name: 'bingbot' },
];

/** A known crawler name. The raw user-agent is not stored. */
export function crawlerName(ua: string | null): string | undefined {
  if (!ua) return undefined;
  return CRAWLERS.find((item) => item.re.test(ua))?.name;
}
