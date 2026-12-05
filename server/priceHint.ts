import { BROWSER_UA } from './pages';

/**
 * A public PriceTrack markdown page is a hint, not a source.
 * The REST API needs a key. These pages do not. The hint is kept only when
 * the vendor's own page states the same amount next to the plan name.
 */

export interface HintPlan {
  plan: string;
  amount: number;
  billing: string;
}

export interface PriceHint {
  slug: string;
  plans: HintPlan[];
}

const SLUGS: Record<string, string> = {
  notion: 'notion',
  figma: 'figma',
  slack: 'slack',
  zoom: 'zoom',
  github: 'github',
  linear: 'linear',
  asana: 'asana',
  clickup: 'clickup',
  canva: 'canva',
  miro: 'miro',
  loom: 'loom',
  calendly: 'calendly',
  dropbox: 'dropbox',
  shopify: 'shopify',
  webflow: 'webflow',
  vercel: 'vercel',
  netlify: 'netlify',
  sentry: 'sentry',
  intercom: 'intercom',
  zendesk: 'zendesk',
  mailchimp: 'mailchimp',
  hubspot: 'hubspot',
  airtable: 'airtable',
  monday: 'monday',
  trello: 'trello',
};

function stripTags(value: string): string {
  return value
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

function readAmount(cell: string): number | undefined {
  if (/free|custom/i.test(cell) && !/(?:\$|€|\bUSD\b|\bEUR\b)/.test(cell)) return undefined;
  const match = cell.match(/(?:\$|€)?\s?(\d{1,4}(?:[.,]\d{1,2})?)/);
  if (!match?.[1]) return undefined;
  const amount = Number(match[1].replace(',', '.'));
  return Number.isFinite(amount) && amount > 0 && amount < 10000 ? amount : undefined;
}

/** Current plan rows from a public product markdown page. History and the page URL are ignored. */
export function parseHintMarkdown(markdown: string): HintPlan[] {
  const table = markdown.split('## Current plans')[1]?.split(/\n## /)[0] ?? '';
  const plans: HintPlan[] = [];
  for (const line of table.split('\n')) {
    const cells = line.split('|').map((cell) => cell.trim()).filter(Boolean);
    if (cells.length < 2) continue;
    if (cells[0] === 'Plan' || /^-+$/.test(cells[0].replace(/\s/g, ''))) continue;
    const amount = readAmount(cells[1] ?? '');
    if (amount === undefined) continue;
    plans.push({ plan: cells[0] ?? '', amount, billing: cells[2] ?? '' });
  }
  return plans;
}

/** A price token, not a longer number that merely contains these digits. */
export function moneyPresent(text: string, amount: number): boolean {
  const body = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
  const dotted = body.replace('.', '\\.');
  const comma = body.replace('.', ',');
  const symbol = new RegExp(`(?:\\$|€|\\bUSD\\b|\\bEUR\\b)\\s?${dotted}(?!\\d)`, 'i');
  if (symbol.test(text)) return true;
  if (Number.isInteger(amount)) return false;
  if (new RegExp(`(?:\\$|€)\\s?${comma}(?!\\d)`, 'i').test(text)) return true;
  return new RegExp(`(?<![\\d.])${dotted}(?!\\d)`).test(text);
}

/**
 * Lines whose amount sits next to the plan name on the vendor page.
 * A hint amount the vendor page does not state is dropped.
 */
export function confirmedHintLines(rawHtml: string, plans: readonly HintPlan[]): string {
  const text = stripTags(rawHtml);
  const lines: string[] = [];
  for (const plan of plans) {
    const at = text.toLowerCase().indexOf(plan.plan.toLowerCase());
    if (at < 0) continue;
    const window = text.slice(Math.max(0, at - 120), at + 200);
    if (!moneyPresent(window, plan.amount)) continue;
    const billing = plan.billing ? ` ${plan.billing}` : '';
    lines.push(`${plan.plan} — $${plan.amount}${billing}`);
  }
  return lines.join('\n');
}

/**
 * Vendor-stated rates win. The hint fills in only when the vendor page has
 * no stated rate lines and it states the hinted amount itself.
 */
export function applyVendorHint(stated: string, rawHtml: string, hint: PriceHint | undefined): string {
  if (stated.trim()) return stated;
  if (!hint) return '';
  return confirmedHintLines(rawHtml, hint.plans);
}

/** The hint is dropped when the public page is slower than the vendor read. */
export function readPriceHintWithin(vendorId: string, ms = 800): Promise<PriceHint | undefined> {
  return Promise.race([
    readPriceHint(vendorId),
    new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), ms)),
  ]);
}

export async function readPriceHint(vendorId: string): Promise<PriceHint | undefined> {
  const slug = SLUGS[vendorId];
  if (!slug) return undefined;
  try {
    const res = await fetch(`https://pricetrack.dev/products/${slug}.md`, {
      headers: { 'User-Agent': BROWSER_UA, Accept: 'text/plain' },
      signal: AbortSignal.timeout(1500),
    });
    if (!res.ok) return undefined;
    const plans = parseHintMarkdown(await res.text());
    if (!plans.length) return undefined;
    return { slug, plans };
  } catch {
    return undefined;
  }
}
