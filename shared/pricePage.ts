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
