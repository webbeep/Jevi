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
  const text = raw.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ');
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
    const yearlyName = /\bannual\b/i.test(page.plan);
    if (yearlyName && page.period === 'month') view.yearlyPerMonth = page.amount;
    else if (page.period === 'month') view.monthly = page.amount;
    else if (page.period === 'year') view.yearlyTotal = page.amount;
    else view.once = page.amount;
    groups.set(key, view);
  }
  return [...groups.values()];
}

/** "billed monthly $X" and "billed yearly $Y/mo" only when that figure is stored. */
/** One sentence a reader can quote without the rest of the page. */
function rate(amount: number, each: string | undefined): string {
  return each ? `${moneyText(amount)}/${each}/month` : `${moneyText(amount)}/month`;
}

export function planSentence(view: BillingView): string {
  const costs: string[] = [];
  if (view.monthly !== undefined) costs.push(`${rate(view.monthly, view.each)} billed monthly`);
  if (view.yearlyPerMonth !== undefined) costs.push(`${rate(view.yearlyPerMonth, view.each)} billed yearly`);
  else if (view.yearlyTotal !== undefined) costs.push(`${moneyText(view.yearlyTotal)} billed yearly`);
  if (view.once !== undefined && costs.length === 0) costs.push(moneyText(view.once));
  const name = `${view.product} ${view.plan}`.trim();
  const parts = [costs.length ? `${name} costs ${costs.join(', ')}` : name, ...(view.extra ?? [])]
    .map((part) => part.replace(/\.+$/, ''));
  return `${parts.join('. ')}, checked ${checkedLabel(view.checked)}`;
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

export function priceJsonLd(page: PricePage): string {
  const name = `${page.product} ${page.plan}`;
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product',
        name,
        offers: {
          '@type': 'Offer',
          price: String(Math.round(page.amount * 100) / 100),
          priceCurrency: 'USD',
          url: page.vendorUrl,
        },
      },
      {
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: `What does ${name} cost?`,
            acceptedAnswer: { '@type': 'Answer', text: heroLine(page) },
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
