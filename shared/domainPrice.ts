/**
 * Porkbun registration and renewal prices.
 * The figures are the current single-year prices on the pricing page and the public API.
 * A coupon is not subtracted. A transfer is a one-year price only when it equals renewal.
 */

import { checkedLabel, moneyText } from './pricePage';
import { PORKBUN_CHECKED, PORKBUN_PAGE, PORKBUN_TLDS, type PorkbunTld } from './porkbunPrices';

export const PORKBUN_URL = PORKBUN_PAGE;
export const DOMAIN_CONTROLS = ['com', 'net', 'ai'] as const;
/** The .ai TLD page states this term. The transfer figure is not a one-year price. */
export const AI_PAGE = 'https://porkbun.com/tld/ai';
export const AI_TRANSFER_CENTS = 16509;

/** Popular extensions compared on the domains page. */
export const DOMAIN_POPULAR = ['ai', 'app', 'biz', 'blog', 'co', 'com', 'dev', 'info', 'io', 'me', 'net', 'online', 'org', 'pro', 'shop', 'site', 'store', 'tech', 'us', 'xyz'] as const;

/**
 * TLD pages opened on 2026-12-08. Only .ai stated a minimum term.
 * com.ai, org.ai, and net.ai did not.
 */
const MIN_TERM_READ = new Set<string>(['com', 'net', 'org', 'io', 'co', 'xyz', 'shop', 'online', 'store', 'dev', 'app', 'tech', 'site', 'info', 'me', 'blog', 'pro', 'us', 'biz', 'ai', 'com.ai', 'org.ai', 'net.ai']);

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
  const match = query.match(/\b(?:for|over) (\d{1,2}) years?\b/i) ?? query.match(/\b(\d{1,2})-year\b/i);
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
  const base = row.registration === row.renewal
    ? `.${tld} at Porkbun is the same price: the first year and renewal are both ${first} a year. Two years is ${two}. Five years is ${five}.`
    : `.${tld} at Porkbun: the first year is ${first} and renewal is ${renew} a year. Two years is ${two}. Five years is ${five}.`;
  if (tld !== 'ai') return `${base} ${from}`;
  const minimum = moneyText(dollars(row.registration * 2));
  const transfer = moneyText(dollars(AI_TRANSFER_CENTS));
  return `${base} Porkbun requires a minimum term of 2 years for .ai registration and renewals, so the minimum to register is ${minimum}. A .ai transfer is ${transfer} and includes a 2-year renewal, which is not a one-year price. ${from} The minimum term is stated at ${AI_PAGE}.`;
}

const EXTENSION = /\.[a-z0-9-]+(?:\.[a-z0-9-]+)*/g;

/** Extensions named in the question. porkbun.com does not count as .com. */
export function extensionTokens(query: string): string[] {
  const found: string[] = [];
  const lower = query.toLowerCase();
  for (const match of lower.matchAll(EXTENSION)) {
    const index = match.index ?? 0;
    if (lower.slice(Math.max(0, index - 8), index).endsWith('porkbun')) continue;
    const name = match[0].slice(1);
    if (!found.includes(name)) found.push(name);
  }
  return found;
}

export type CompareYears = 2 | 3 | 5;

export interface DomainCompare {
  years: CompareYears;
  left: string;
  right: string;
  leftTotal: number;
  rightTotal: number;
  leftFirst: number;
  rightFirst: number;
  leftRenewal: number;
  rightRenewal: number;
  cheaper: string | null;
  firstCheaper: string | null;
  mode: 'winner' | 'gap';
}

function compareYears(query: string): CompareYears | undefined {
  const years = yearsAsked(query);
  if (years === 2 || years === 3 || years === 5) return years;
  return undefined;
}

/** Two Porkbun extensions over 2, 3, or 5 years, or a comparison that cannot be scored. */
export function compareAsk(query: string): boolean {
  if (!/\bporkbun\b/i.test(query)) return false;
  if (extensionTokens(query).length < 2) return false;
  return /\b(?:cheaper|compare|versus|vs)\b/i.test(query) || (/\bmore\b/i.test(query) && /\bthan\b/i.test(query));
}

export function compareQuote(query: string): DomainCompare | undefined {
  if (!compareAsk(query)) return undefined;
  const tokens = extensionTokens(query);
  const years = compareYears(query);
  if (tokens.length !== 2 || !years) return undefined;
  const left = tokens[0]!;
  const right = tokens[1]!;
  const a = PORKBUN_TLDS[left];
  const b = PORKBUN_TLDS[right];
  if (!a || !b) return undefined;
  const leftTotal = yearsTotal(a, years);
  const rightTotal = yearsTotal(b, years);
  const mode = /\bmore\b/i.test(query) && /\bthan\b/i.test(query) ? 'gap' : 'winner';
  return {
    years,
    left,
    right,
    leftTotal,
    rightTotal,
    leftFirst: a.registration,
    rightFirst: b.registration,
    leftRenewal: a.renewal,
    rightRenewal: b.renewal,
    cheaper: leftTotal === rightTotal ? null : leftTotal < rightTotal ? left : right,
    firstCheaper: a.registration === b.registration ? null : a.registration < b.registration ? left : right,
    mode,
  };
}

export function compareHeroCents(quote: DomainCompare): number {
  if (quote.mode === 'gap') return Math.abs(quote.leftTotal - quote.rightTotal);
  if (quote.cheaper === quote.right) return quote.rightTotal;
  return quote.leftTotal;
}

function renewalCount(years: number): string {
  const rest = years - 1;
  return rest === 1 ? '1 renewal' : `${rest} renewals`;
}

export function compareSentence(quote: DomainCompare): string {
  const left = `.${quote.left}`;
  const right = `.${quote.right}`;
  const leftTotal = moneyText(dollars(quote.leftTotal));
  const rightTotal = moneyText(dollars(quote.rightTotal));
  const rest = quote.years - 1;
  const formula = `${quote.years} years is the first year plus ${renewalCount(quote.years)}: ${left} is ${moneyText(dollars(quote.leftFirst))} plus ${rest} times ${moneyText(dollars(quote.leftRenewal))}, and ${right} is ${moneyText(dollars(quote.rightFirst))} plus ${rest} times ${moneyText(dollars(quote.rightRenewal))}.`;
  const tail = `From ${PORKBUN_URL}, checked ${checkedLabel(PORKBUN_CHECKED)}.`;
  const first = quote.firstCheaper ? `In the first year, .${quote.firstCheaper} is cheaper.` : 'In the first year, they cost the same.';
  if (quote.mode === 'gap') {
    const gap = Math.abs(quote.leftTotal - quote.rightTotal);
    if (gap === 0) return `Over ${quote.years} years at Porkbun, ${left} and ${right} cost the same, ${leftTotal}. ${formula} ${tail}`;
    const more = moneyText(dollars(gap));
    const word = quote.leftTotal > quote.rightTotal ? 'more' : 'less';
    return `Over ${quote.years} years at Porkbun, ${left} costs ${more} ${word} than ${right}. ${left} is ${leftTotal} and ${right} is ${rightTotal}. ${formula} ${tail}`;
  }
  if (!quote.cheaper) return `Over ${quote.years} years at Porkbun, ${left} and ${right} cost the same, ${leftTotal}. ${first} ${formula} ${tail}`;
  const other = quote.cheaper === quote.left ? quote.right : quote.left;
  const cheapTotal = quote.cheaper === quote.left ? leftTotal : rightTotal;
  const otherTotal = quote.cheaper === quote.left ? rightTotal : leftTotal;
  return `Over ${quote.years} years at Porkbun, .${quote.cheaper} is cheaper than .${other}. .${quote.cheaper} is ${cheapTotal} and .${other} is ${otherTotal}. ${first} ${formula} ${tail}`;
}

export function compareMissing(query: string): string {
  const tokens = extensionTokens(query);
  if (tokens.length !== 2) return 'Name two extensions. There is no winner.';
  const missing = tokens.filter((tld) => !PORKBUN_TLDS[tld]);
  if (missing.length === 1) return `.${missing[0]} is not in the checked Porkbun list. There is no winner.`;
  if (missing.length > 1) return `${missing.map((tld) => `.${tld}`).join(' and ')} are not in the checked Porkbun list. There is no winner.`;
  return 'The checked comparison is for 2, 3, or 5 years. There is no winner.';
}

/** One sentence for a 5-year pair whose first-year winner flips. */
export function comparePageLine(quote: DomainCompare): string | undefined {
  if (!quote.cheaper || !quote.firstCheaper || quote.cheaper === quote.firstCheaper) return undefined;
  const left = `.${quote.left}`;
  const right = `.${quote.right}`;
  const winner = `.${quote.cheaper}`;
  const loser = quote.cheaper === quote.left ? right : left;
  const winnerTotal = moneyText(dollars(quote.cheaper === quote.left ? quote.leftTotal : quote.rightTotal));
  const loserTotal = moneyText(dollars(quote.cheaper === quote.left ? quote.rightTotal : quote.leftTotal));
  const firstName = `.${quote.firstCheaper}`;
  const firstMoney = moneyText(dollars(quote.firstCheaper === quote.left ? quote.leftFirst : quote.rightFirst));
  const otherFirst = moneyText(dollars(quote.firstCheaper === quote.left ? quote.rightFirst : quote.leftFirst));
  const rest = quote.years - 1;
  return `Over ${quote.years} years at Porkbun, ${winner} is cheaper than ${loser}: ${winner} is ${winnerTotal} and ${loser} is ${loserTotal}, ${firstName} is cheaper in the first year at ${firstMoney} versus ${otherFirst}, and ${quote.years} years is the first year plus ${rest} renewals (${left} is ${moneyText(dollars(quote.leftFirst))} plus ${rest} times ${moneyText(dollars(quote.leftRenewal))}, and ${right} is ${moneyText(dollars(quote.rightFirst))} plus ${rest} times ${moneyText(dollars(quote.rightRenewal))}), from ${PORKBUN_URL}, checked ${checkedLabel(PORKBUN_CHECKED)}.`;
}

export function domainCompareLines(): string[] {
  const lines: string[] = [];
  for (let i = 0; i < DOMAIN_POPULAR.length; i++) {
    for (let j = i + 1; j < DOMAIN_POPULAR.length; j++) {
      const quote = compareQuote(`which is cheaper over 5 years at Porkbun, .${DOMAIN_POPULAR[i]} or .${DOMAIN_POPULAR[j]}?`);
      const line = quote ? comparePageLine(quote) : undefined;
      if (line) lines.push(line);
    }
  }
  return lines;
}

export type AiTerm = { kind: 'minimum'; cents: number } | { kind: 'transfer'; cents: number } | { kind: 'unstated'; tld: string };

/** A minimum term, or the .ai transfer that includes two years. */
export function aiTermAsk(query: string): boolean {
  if (!/\bporkbun\b/i.test(query)) return false;
  const tokens = extensionTokens(query);
  if (tokens.length !== 1) return false;
  if (tokens[0] === 'ai' && /\btransfer\b/i.test(query)) return true;
  return /\bminimum\b/i.test(query) && /\b(?:term|register|registration)\b/i.test(query);
}

export function aiTermQuote(query: string): AiTerm | undefined {
  if (!aiTermAsk(query)) return undefined;
  const tld = extensionTokens(query)[0];
  if (!tld || !PORKBUN_TLDS[tld]) return undefined;
  if (tld === 'ai' && /\btransfer\b/i.test(query)) return { kind: 'transfer', cents: AI_TRANSFER_CENTS };
  if (tld === 'ai') {
    const row = PORKBUN_TLDS.ai;
    if (!row) return undefined;
    return { kind: 'minimum', cents: row.registration * 2 };
  }
  if (!MIN_TERM_READ.has(tld)) return undefined;
  return { kind: 'unstated', tld };
}

export function aiTermSentence(quote: AiTerm): string {
  const checked = checkedLabel(PORKBUN_CHECKED);
  const yearly = PORKBUN_TLDS.ai ? moneyText(dollars(PORKBUN_TLDS.ai.registration)) : '';
  switch (quote.kind) {
    case 'minimum':
      return `The minimum term to register .ai at Porkbun is 2 years, which is ${moneyText(dollars(quote.cents))}. That is 2 times the ${yearly} yearly price. Porkbun requires a minimum term of 2 years for .ai registration and renewals. From ${AI_PAGE}, checked ${checked}.`;
    case 'transfer':
      return `The transfer price of .ai at Porkbun is ${moneyText(dollars(quote.cents))}. It includes a 2-year renewal, and it is not a one-year price. The yearly registration and renewal are ${yearly}. From ${AI_PAGE}, checked ${checked}.`;
    case 'unstated':
      return `Porkbun does not state a minimum term for .${quote.tld} on its TLD page.`;
    default: {
      const unreachable: never = quote;
      return unreachable;
    }
  }
}

export function aiTermMissing(query: string): string {
  const tld = extensionTokens(query)[0];
  const name = tld ? `.${tld}` : 'that extension';
  return `${name} is not in the checked Porkbun list. There is no winner.`;
}
