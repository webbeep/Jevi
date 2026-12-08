/**
 * Porkbun registration and renewal prices.
 * The figures are the current single-year prices on the pricing page and the public API.
 * A coupon is not subtracted. A transfer is a one-year price only when it equals renewal.
 */

import { checkedLabel, moneyText } from './pricePage';
import { PORKBUN_CHECKED, PORKBUN_PAGE, PORKBUN_TLDS, type PorkbunTld } from './porkbunPrices';

export const PORKBUN_URL = PORKBUN_PAGE;
export const DOMAIN_CONTROLS = ['com', 'net', 'ai'] as const;

export type DomainRole = 'registration' | 'renewal' | 'transfer' | 'total';

export interface DomainQuote {
  tld: string;
  role: DomainRole;
  years?: number;
  cents: number;
  registration: number;
  renewal: number;
}

function dollars(cents: number): number {
  return cents / 100;
}

export function yearsTotal(row: PorkbunTld, years: number): number {
  return row.registration + (years - 1) * row.renewal;
}

/** The extension the question names. The longest stored name wins. */
export function tldAsked(query: string): string | undefined {
  let best: string | undefined;
  for (const match of query.toLowerCase().matchAll(/\.[a-z0-9-]+(?:\.[a-z0-9-]+)*/g)) {
    const name = match[0].slice(1);
    if (!PORKBUN_TLDS[name]) continue;
    if (best === undefined || name.length > best.length) best = name;
  }
  return best;
}

export function yearsAsked(query: string): number | undefined {
  const match = query.match(/\bfor (\d{1,2}) years?\b/i) ?? query.match(/\b(\d{1,2})-year\b/i);
  if (!match) return undefined;
  const years = Number(match[1]);
  return years >= 1 && years <= 10 ? years : undefined;
}

export function roleAsked(query: string): DomainRole | undefined {
  const years = yearsAsked(query);
  if (/\btransfer\b/i.test(query) && years === undefined) return 'transfer';
  if (years !== undefined && /\b(?:total|keep|keeping|cost|price)\b/i.test(query)) return 'total';
  if (/\brenew(?:al|s|ing)?\b/i.test(query)) return 'renewal';
  if (/\b(?:first[- ]year|registration|register)\b/i.test(query)) return 'registration';
  return undefined;
}

/** A Porkbun registration, renewal, transfer, or multi-year total. */
export function domainAsk(query: string): boolean {
  if (!/\bporkbun\b/i.test(query)) return false;
  if (!tldAsked(query)) return false;
  return /\b(?:price|prices|cost|costs|total|renewal|renew|registration|register|transfer|year|years|keep|keeping)\b/i.test(query);
}

export function domainQuote(query: string): DomainQuote | undefined {
  const tld = tldAsked(query);
  const role = roleAsked(query);
  if (!tld || !role) return undefined;
  const row = PORKBUN_TLDS[tld];
  if (!row) return undefined;
  const base = { tld, registration: row.registration, renewal: row.renewal };
  switch (role) {
    case 'registration':
      return { ...base, role, cents: row.registration };
    case 'renewal':
      return { ...base, role, cents: row.renewal };
    case 'transfer':
      if (row.transfer === undefined) return undefined;
      return { ...base, role, cents: row.transfer };
    case 'total': {
      const years = yearsAsked(query);
      if (years === undefined) return undefined;
      return { ...base, role, years, cents: yearsTotal(row, years) };
    }
    default: {
      const unreachable: never = role;
      return unreachable;
    }
  }
}

export function domainSentence(quote: DomainQuote): string {
  const name = `.${quote.tld}`;
  const checked = checkedLabel(PORKBUN_CHECKED);
  const first = moneyText(dollars(quote.registration));
  const renew = moneyText(dollars(quote.renewal));
  const asked = moneyText(dollars(quote.cents));
  const tail = `From ${PORKBUN_URL}, checked ${checked}.`;
  switch (quote.role) {
    case 'registration':
      return `The first-year registration of ${name} at Porkbun is ${asked}. Renewal is ${renew} a year. ${tail}`;
    case 'renewal':
      return `The renewal price of ${name} at Porkbun is ${asked} a year. The first year is ${first}. ${tail}`;
    case 'transfer':
      return `The transfer price of ${name} at Porkbun is ${asked} for one year. It matches the one-year renewal. ${tail}`;
    case 'total': {
      const years = quote.years ?? 1;
      const rest = years - 1;
      if (rest === 0) return `Keeping ${name} for 1 year at Porkbun is ${asked}. That is the first-year registration. ${tail}`;
      const renewals = rest === 1 ? 'the other year renews' : `the other ${rest} years renew`;
      return `Keeping ${name} for ${years} years at Porkbun is ${asked}. The first year is ${first} and ${renewals} at ${renew} a year. ${tail}`;
    }
    default: {
      const unreachable: never = quote.role;
      return unreachable;
    }
  }
}

export function domainMissing(query: string): string {
  const tld = tldAsked(query);
  const name = tld ? `.${tld}` : 'that extension';
  return `Porkbun does not state that price for ${name} on its pricing page.`;
}

/** Differing first-year and renewal prices, then the same-price controls. */
export function domainPageLines(): string[] {
  const differ = Object.keys(PORKBUN_TLDS)
    .filter((tld) => {
      const row = PORKBUN_TLDS[tld];
      return row !== undefined && row.registration !== row.renewal;
    })
    .sort();
  const lines = differ.flatMap((tld) => {
    const line = domainPageLine(tld);
    return line ? [line] : [];
  });
  for (const tld of DOMAIN_CONTROLS) {
    const row = PORKBUN_TLDS[tld];
    if (!row || row.registration !== row.renewal) continue;
    const line = domainPageLine(tld);
    if (line) lines.push(line);
  }
  return lines;
}

export function domainPageLine(tld: string): string | undefined {
  const row = PORKBUN_TLDS[tld];
  if (!row) return undefined;
  const first = moneyText(dollars(row.registration));
  const renew = moneyText(dollars(row.renewal));
  const two = moneyText(dollars(yearsTotal(row, 2)));
  const five = moneyText(dollars(yearsTotal(row, 5)));
  const from = `From ${PORKBUN_URL}, checked ${checkedLabel(PORKBUN_CHECKED)}.`;
  if (row.registration === row.renewal) {
    return `.${tld} at Porkbun is the same price: the first year and renewal are both ${first} a year. Two years is ${two}. Five years is ${five}. ${from}`;
  }
  return `.${tld} at Porkbun: the first year is ${first} and renewal is ${renew} a year. Two years is ${two}. Five years is ${five}. ${from}`;
}
