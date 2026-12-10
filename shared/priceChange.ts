export type ChangeKind = 'amount' | 'limit' | 'basis' | 'free';

/** A vendor plan fact that moved, proved by an archived page and the live vendor page. */
export interface PriceChange {
  slug: string;
  product: string;
  plan: string;
  basis: 'monthly' | 'yearly';
  /** month: the figure is a per-month price. year: the figure is a yearly total. */
  unit: 'month' | 'year';
  oldAmount: number;
  newAmount: number;
  detected: string;
  vendorUrl: string;
  archiveUrl: string;
  archiveDay: string;
  kind: ChangeKind;
  /** One sentence a reader can quote. */
  sentence: string;
  hero: string;
  /** Phrases that must all appear in a question before this row is the answer. */
  asks: string[];
  /** A short span the live vendor page has to still contain. */
  livePhrase: string;
}

/** True when the archive extract states the old phrase and the live extract states a different new phrase. */
export function phraseShift(oldText: string, newText: string, oldPhrase: string, newPhrase: string): boolean {
  const old = oldText.toLowerCase();
  const live = newText.toLowerCase();
  const then = oldPhrase.toLowerCase();
  const now = newPhrase.toLowerCase();
  if (!then || !now || then === now) return false;
  return old.includes(then) && !old.includes(now) && live.includes(now) && !live.includes(then);
}

/** True when the live extract adds a phrase the archive extract does not contain. */
export function addedPhrase(oldText: string, newText: string, phrase: string): boolean {
  const needle = phrase.toLowerCase();
  if (!needle) return false;
  return newText.toLowerCase().includes(needle) && !oldText.toLowerCase().includes(needle);
}

function windowOf(text: string, plan: string): string {
  const i = text.toLowerCase().indexOf(plan.toLowerCase());
  if (i < 0) return '';
  return text.slice(i, i + 240);
}

function dollars(text: string): number[] {
  const out: number[] = [];
  const re = /\$?\s*(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{2}))?/g;
  for (const match of text.matchAll(re)) {
    const whole = match[1].replace(/,/g, '');
    const amount = Number(match[2] ? `${whole}.${match[2]}` : whole);
    if (amount > 0 && amount < 100000) out.push(amount);
  }
  return out;
}

/**
 * List price in a short window taken from a pricing page.
 * A "Regular price" beats a promo still printed beside it.
 * "Starting at $A /mo (Billed at $B /year)" is monthly A and yearly B.
 * Two "$N / month" figures in a row are yearly-per-month, then month-to-month.
 * "$N /monthly" or "N USD per month Billed yearly" is that single figure.
 */
export function listedPrice(text: string, plan: string, basis: 'monthly' | 'yearly'): number | undefined {
  const window = windowOf(text, plan);
  if (!window) return undefined;
  const labeled = window.match(basis === 'yearly'
    ? /price-annually[\s\S]{0,160}?\$\s*(\d+(?:\.\d{2})?)/i
    : /price-monthly[\s\S]{0,160}?\$\s*(\d+(?:\.\d{2})?)/i);
  if (labeled) return Number(labeled[1]);
  const regular = window.match(/Regular price\s+\$?\s*(\d+(?:\.\d{2})?)/i);
  if (regular && basis === 'yearly') return Number(regular[1]);
  const starting = window.match(/Starting at\s+\$?\s*([\d,]+(?:\.\d{2})?)\s*\/\s*mo[\s\S]{0,40}?Billed at\s+\$?\s*([\d,]+(?:\.\d{2})?)\s*\/\s*year/i);
  if (starting) return Number((basis === 'monthly' ? starting[1] : starting[2]).replace(/,/g, ''));
  const pair = [...window.matchAll(/\$\s*(\d+(?:\.\d{2})?)\s*\/\s*month/gi)];
  if (pair.length >= 2) return Number(basis === 'yearly' ? pair[0][1] : pair[1][1]);
  const monthly = window.match(/\$\s*(\d+(?:\.\d{2})?)\s*\/\s*monthly/i);
  if (monthly && basis === 'monthly') return Number(monthly[1]);
  const user = window.match(/\$\s*(\d+(?:\.\d{2})?)\s*\/\s*user\s*\/\s*month/i);
  if (user && basis === 'monthly') return Number(user[1]);
  const usd = window.match(/(\d+(?:\.\d{2})?)\s+USD\s+per\s+month/i);
  if (usd && basis === 'yearly') return Number(usd[1]);
  const annual = window.match(/(\d+(?:\.\d{2})?)\s*\/\s*month,\s*billed annually/i);
  if (annual && basis === 'yearly') return Number(annual[1]);
  const afterAnnual = window.match(/billed annually[\s\S]{0,80}?(\d+(?:\.\d{2})?)\s*\/\s*month/i);
  if (afterAnnual && basis === 'monthly') return Number(afterAnnual[1]);
  const bare = dollars(window);
  return bare.length === 1 ? bare[0] : undefined;
}

export function priceShift(
  oldText: string,
  newText: string,
  plan: string,
  basis: 'monthly' | 'yearly',
): { oldAmount: number; newAmount: number } | undefined {
  const oldAmount = listedPrice(oldText, plan, basis);
  const newAmount = listedPrice(newText, plan, basis);
  if (oldAmount === undefined || newAmount === undefined || oldAmount === newAmount) return undefined;
  return { oldAmount, newAmount };
}
