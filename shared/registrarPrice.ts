/**
 * Namecheap listed prices beside the Porkbun price for the same role.
 * A coupon code and a struck regular price are not the price you pay.
 * The all-in renewal adds the $0.20 ICANN fee only when Namecheap lists that TLD.
 * Five renewal years are five times the renewal, computed from those yearly figures.
 */

import { checkedLabel, moneyText } from './pricePage';
import { PORKBUN_CHECKED, PORKBUN_PAGE, PORKBUN_TLDS } from './porkbunPrices';

export const NAMECHEAP_CHECKED = '2026-12-08';
export const NAMECHEAP_DOMAINS = 'https://www.namecheap.com/domains/';
export const NAMECHEAP_ICANN_PAGE = 'https://www.namecheap.com/legal/domains/icann-fee/';
export const NAMECHEAP_COM_PAGE = 'https://www.namecheap.com/support/knowledgebase/article.aspx/10840/2201/com-price-change-november-1-2026/';
export const ICANN_FEE_CENTS = 20;

interface Listed {
  /** The table price you pay. Not a coupon code. */
  pay: number;
  /** The regular price on that row. Not the price you pay unless the question asks for it. */
  regular: number;
}

interface NamecheapRow {
  register: Listed;
  renew: Listed;
  transfer: Listed;
  /** True when the legal fee list includes this TLD. */
  icann: boolean;
  /** Visible minimum registration term, in years, when the domains page states one. */
  minRegisterYears?: number;
}

/**
 * Table prices from the domains pricing details.
 * .com regular registration, transfer, and renewal were also on the
 * November 1, 2026 price-change article fetched 2026-12-08, without the ICANN fee.
 * .io and .ai are not on the ICANN fee list.
 */
const NAMECHEAP: Record<string, NamecheapRow> = {
  com: {
    register: { pay: 1208, regular: 1598 },
    renew: { pay: 1998, regular: 1998 },
    transfer: { pay: 1228, regular: 1598 },
    icann: true,
  },
  net: {
    register: { pay: 1248, regular: 1498 },
    renew: { pay: 1858, regular: 1858 },
    transfer: { pay: 1298, regular: 1498 },
    icann: true,
  },
  org: {
    register: { pay: 848, regular: 1448 },
    renew: { pay: 1898, regular: 1898 },
    transfer: { pay: 1228, regular: 1448 },
    icann: true,
  },
  ai: {
    register: { pay: 8998, regular: 8998 },
    renew: { pay: 11498, regular: 11498 },
    transfer: { pay: 9998, regular: 9998 },
    icann: false,
    minRegisterYears: 2,
  },
};

export type RegistrarKind =
  | 'sale'
  | 'regular'
  | 'renewal'
  | 'allin'
  | 'transfer'
  | 'transferRegular'
  | 'includes'
  | 'notRenewal'
  | 'cheaper'
  | 'gap'
  | 'term';

export interface RegistrarQuote {
  tld: string;
  kind: RegistrarKind;
  years: number;
  heroCents: number;
  plan: string;
  sentence: string;
  url: string;
}

function dollars(cents: number): number {
  return cents / 100;
}

function money(cents: number): string {
  return moneyText(dollars(cents));
}

function checked(): string {
  return checkedLabel(NAMECHEAP_CHECKED);
}

function porkbunChecked(): string {
  return checkedLabel(PORKBUN_CHECKED);
}

/** One stored Namecheap extension. namecheap.com and porkbun.com are not that extension. */
export function registrarTld(query: string): string | undefined {
  const lower = query.toLowerCase();
  let best: string | undefined;
  for (const match of lower.matchAll(/\.[a-z0-9-]+/g)) {
    const index = match.index ?? 0;
    const before = lower.slice(Math.max(0, index - 10), index);
    if (before.endsWith('namecheap') || before.endsWith('porkbun')) continue;
    const name = match[0].slice(1);
    if (!NAMECHEAP[name]) continue;
    if (best === undefined || name.length > best.length) best = name;
  }
  return best;
}

function namesNamecheap(query: string): boolean {
  return /\bnamecheap\b/i.test(query);
}

function namesPorkbun(query: string): boolean {
  return /\bporkbun\b/i.test(query);
}

function renewalYears(query: string): number {
  const match = query.match(/\b(?:for|over) (\d{1,2}) years?\b/i);
  if (!match) return 1;
  const years = Number(match[1]);
  return years >= 1 && years <= 10 ? years : 1;
}

function asksAllIn(query: string): boolean {
  return /\ball[- ]in\b/i.test(query)
    || /\b(?:plus|with|including|counting) the icann\b/i.test(query);
}

function asksRegular(query: string): boolean {
  return /\bregular\b/i.test(query) || /\bstruck\b/i.test(query);
}

/** A Namecheap role, an ICANN-fee question, or a Porkbun versus Namecheap renewal. */
export function registrarAsk(query: string): boolean {
  if (namesNamecheap(query)) return true;
  if (/\bicann\b/i.test(query) && registrarTld(query)) return true;
  return namesPorkbun(query) && namesNamecheap(query);
}

function kindAsked(query: string, tld: string): RegistrarKind {
  const row = NAMECHEAP[tld];
  if (row?.minRegisterYears && /\b(?:minimum|term)\b/i.test(query)) return 'term';
  if (namesPorkbun(query) && namesNamecheap(query) && /\bmore\b/i.test(query) && /\bthan\b/i.test(query)) return 'gap';
  if (namesPorkbun(query) && namesNamecheap(query) && /\b(?:cheaper|which)\b/i.test(query)) return 'cheaper';
  if (/\bicann\b/i.test(query) && /\b(?:include|includes|including|add|adds|added)\b/i.test(query)) return 'includes';
  if (/\$\s?\d/.test(query) && /\brenewal\b/i.test(query) && /\b(?:is|isn't|not)\b/i.test(query)) return 'notRenewal';
  if (asksAllIn(query)) return 'allin';
  if (/\btransfer\b/i.test(query)) return asksRegular(query) ? 'transferRegular' : 'transfer';
  if (asksRegular(query) && !/\brenew/i.test(query)) return 'regular';
  if (/\brenew/i.test(query)) return 'renewal';
  if (/\b(?:first[- ]year|registration|register|sale)\b/i.test(query)) return 'sale';
  return 'renewal';
}

function allInRenewal(row: NamecheapRow): number {
  return row.renew.pay + (row.icann ? ICANN_FEE_CENTS : 0);
}

function feeClause(row: NamecheapRow): string {
  if (!row.icann) return 'Namecheap does not add the $0.20 ICANN fee to this extension.';
  return 'The listed price does not include the $0.20 ICANN fee.';
}

function sources(kind: RegistrarKind): string {
  const namecheap = `From ${NAMECHEAP_DOMAINS}`;
  const both = `From ${NAMECHEAP_DOMAINS} and ${PORKBUN_PAGE}`;
  const icann = `From ${NAMECHEAP_ICANN_PAGE} and ${NAMECHEAP_DOMAINS}`;
  switch (kind) {
    case 'includes':
    case 'term':
      return `${icann}, checked ${checked()}.`;
    case 'cheaper':
    case 'gap':
      return `${both}, checked ${checked()}. Porkbun was checked ${porkbunChecked()}.`;
    case 'sale':
    case 'regular':
    case 'renewal':
    case 'allin':
    case 'transfer':
    case 'transferRegular':
    case 'notRenewal':
      return `${namecheap}, checked ${checked()}.`;
    default: {
      const unreachable: never = kind;
      return unreachable;
    }
  }
}

function porkbunRenewal(tld: string): number | undefined {
  return PORKBUN_TLDS[tld]?.renewal;
}

function porkbunRole(tld: string, role: 'registration' | 'renewal' | 'transfer'): number | undefined {
  const row = PORKBUN_TLDS[tld];
  if (!row) return undefined;
  if (role === 'transfer') return row.transfer;
  return row[role];
}

export function registrarQuote(query: string): RegistrarQuote | undefined {
  const tld = registrarTld(query);
  if (!tld) return undefined;
  const row = NAMECHEAP[tld];
  if (!row) return undefined;
  const kind = kindAsked(query, tld);
  const years = renewalYears(query);
  const name = `.${tld}`;
  const listed = row.renew.pay;
  const allIn = allInRenewal(row);
  const porkbun = porkbunRenewal(tld);
  const tail = sources(kind);
  const notCustomer = /\bnew-customer\b/i.test(query) ? ' It is not the new-customer price.' : '';

  switch (kind) {
    case 'sale': {
      const other = porkbunRole(tld, 'registration');
      const porkbunLine = other === undefined ? '' : ` Porkbun's first year for ${name} is ${money(other)} and includes ICANN.`;
      return {
        tld,
        kind,
        years: 1,
        heroCents: row.register.pay,
        plan: 'first year',
        sentence: `The first-year price you pay for ${name} at Namecheap is ${money(row.register.pay)}. The regular first year is ${money(row.register.regular)}. ${feeClause(row)}${porkbunLine} ${tail}`,
        url: NAMECHEAP_DOMAINS,
      };
    }
    case 'regular': {
      const other = porkbunRole(tld, 'registration');
      const porkbunLine = other === undefined ? '' : ` Porkbun's first year for ${name} is ${money(other)} and includes ICANN.`;
      return {
        tld,
        kind,
        years: 1,
        heroCents: row.register.regular,
        plan: 'regular first year',
        sentence: `The regular first-year price of ${name} at Namecheap is ${money(row.register.regular)} a year. ${feeClause(row)} The first-year price you pay is ${money(row.register.pay)}.${porkbunLine} ${tail}`,
        url: NAMECHEAP_DOMAINS,
      };
    }
    case 'renewal':
      return {
        tld,
        kind,
        years: 1,
        heroCents: listed,
        plan: 'renewal',
        sentence: `The listed renewal of ${name} at Namecheap is ${money(listed)} a year. ${feeClause(row)}${notCustomer} ${tail}`,
        url: NAMECHEAP_DOMAINS,
      };
    case 'allin':
      return {
        tld,
        kind,
        years: 1,
        heroCents: allIn,
        plan: 'all-in renewal',
        sentence: row.icann
          ? `The all-in renewal of ${name} at Namecheap is ${money(allIn)} a year. That is the listed ${money(listed)} plus the $0.20 ICANN fee. ${tail}`
          : `Namecheap does not add the $0.20 ICANN fee to ${name}. The renewal stays the listed ${money(listed)} a year. ${tail}`,
        url: row.icann ? NAMECHEAP_DOMAINS : NAMECHEAP_ICANN_PAGE,
      };
    case 'transfer': {
      const other = porkbunRole(tld, 'transfer');
      const porkbunLine = other === undefined ? '' : ` Porkbun's transfer for ${name} is ${money(other)} and includes ICANN.`;
      return {
        tld,
        kind,
        years: 1,
        heroCents: row.transfer.pay,
        plan: 'transfer',
        sentence: `The transfer price you pay for ${name} at Namecheap is ${money(row.transfer.pay)}. The regular transfer is ${money(row.transfer.regular)}. ${feeClause(row)}${porkbunLine} ${tail}`,
        url: NAMECHEAP_DOMAINS,
      };
    }
    case 'transferRegular':
      return {
        tld,
        kind,
        years: 1,
        heroCents: row.transfer.regular,
        plan: 'regular transfer',
        sentence: `The regular transfer price of ${name} at Namecheap is ${money(row.transfer.regular)}. The transfer price you pay is ${money(row.transfer.pay)}. ${feeClause(row)} ${tail}`,
        url: NAMECHEAP_DOMAINS,
      };
    case 'includes':
      return {
        tld,
        kind,
        years: 1,
        heroCents: listed,
        plan: 'listed renewal',
        sentence: row.icann
          ? `No. Namecheap's listed ${name} renewal of ${money(listed)} a year does not include the $0.20 ICANN fee. The fee is added at purchase for ${name}. ${tail}`
          : `No. Namecheap does not add the $0.20 ICANN fee to ${name}. The listed renewal stays ${money(listed)} a year. ${tail}`,
        url: NAMECHEAP_ICANN_PAGE,
      };
    case 'notRenewal': {
      const asked = askedCents(query);
      if (asked === listed) {
        return {
          tld,
          kind,
          years: 1,
          heroCents: listed,
          plan: 'renewal',
          sentence: `Yes. ${money(listed)} is the listed ${name} renewal at Namecheap. ${feeClause(row)} ${tail}`,
          url: NAMECHEAP_DOMAINS,
        };
      }
      if (asked === allIn && row.icann) {
        return {
          tld,
          kind,
          years: 1,
          heroCents: listed,
          plan: 'renewal',
          sentence: `No. ${money(allIn)} is the all-in ${name} renewal, the listed ${money(listed)} plus the $0.20 ICANN fee. It is not the listed renewal. ${tail}`,
          url: NAMECHEAP_DOMAINS,
        };
      }
      return {
        tld,
        kind,
        years: 1,
        heroCents: listed,
        plan: 'renewal',
        sentence: `No. ${asked === undefined ? 'That figure' : money(asked)} is not the listed ${name} renewal at Namecheap. The listed renewal is ${money(listed)} a year. ${feeClause(row)}${notCustomer} ${tail}`,
        url: NAMECHEAP_DOMAINS,
      };
    }
    case 'cheaper':
    case 'gap': {
      if (porkbun === undefined) return undefined;
      const namecheapTotal = allIn * years;
      const porkbunTotal = porkbun * years;
      const gap = Math.abs(namecheapTotal - porkbunTotal);
      const porkbunCheaper = porkbunTotal <= namecheapTotal;
      const winner = porkbunCheaper ? 'Porkbun' : 'Namecheap';
      const winnerCents = porkbunCheaper ? porkbunTotal : namecheapTotal;
      if (kind === 'cheaper') {
        return {
          tld,
          kind,
          years,
          heroCents: years === 1 ? (porkbunCheaper ? porkbun : allIn) : winnerCents,
          plan: years === 1 ? 'renewal' : `${years} renewal years`,
          sentence: `${winner} is cheaper to renew ${name}. Porkbun renewal is ${money(porkbun)} a year and includes ICANN. Namecheap's listed renewal is ${money(listed)} a year. ${row.icann ? `The all-in Namecheap renewal is ${money(allIn)}, the listed price plus the $0.20 ICANN fee.` : 'Namecheap does not add the $0.20 ICANN fee.'} ${years === 1 ? '' : `Over ${years} renewal years, computed as ${years} times the renewal, Porkbun is ${money(porkbunTotal)} and Namecheap is ${money(namecheapTotal)}.`} ${tail}`,
          url: porkbunCheaper ? PORKBUN_PAGE : NAMECHEAP_DOMAINS,
        };
      }
      const namecheapMore = namecheapTotal >= porkbunTotal;
      const subjectNamecheap = /\bnamecheap\b/i.test(query) && query.toLowerCase().indexOf('namecheap') < query.toLowerCase().indexOf('porkbun');
      const more = subjectNamecheap ? namecheapMore : !namecheapMore;
      const word = more ? 'more' : 'less';
      const subject = subjectNamecheap ? 'Namecheap' : 'Porkbun';
      const other = subjectNamecheap ? 'Porkbun' : 'Namecheap';
      return {
        tld,
        kind,
        years,
        heroCents: gap,
        plan: years === 1 ? `${word} per renewal year` : `${word} over ${years} renewal years`,
        sentence: `Computed over ${years} renewal ${years === 1 ? 'year' : 'years'}, ${subject} costs ${money(gap)} ${word} than ${other} to renew ${name}. Porkbun is ${years} × ${money(porkbun)} = ${money(porkbunTotal)}, and that price includes ICANN. Namecheap is ${years} × ${money(allIn)} = ${money(namecheapTotal)}${row.icann ? `, the listed ${money(listed)} plus the $0.20 ICANN fee` : ''}. ${tail}`,
        url: NAMECHEAP_DOMAINS,
      };
    }
    case 'term':
      return {
        tld,
        kind,
        years: row.minRegisterYears ?? 1,
        heroCents: row.register.pay,
        plan: `${row.minRegisterYears ?? 1} years`,
        sentence: `Namecheap states a minimum ${row.minRegisterYears}-year registration for ${name}. The listed registration is ${money(row.register.pay)}. ${feeClause(row)} ${tail}`,
        url: NAMECHEAP_DOMAINS,
      };
    default: {
      const unreachable: never = kind;
      return unreachable;
    }
  }
}

function askedCents(query: string): number | undefined {
  const match = query.match(/\$\s?(\d{1,4}(?:\.\d{1,2})?)/);
  if (!match) return undefined;
  const cents = Math.round(Number(match[1]) * 100);
  return Number.isFinite(cents) ? cents : undefined;
}

export function registrarMissing(query: string): string {
  const tld = registrarTld(query);
  if (!tld) return 'That extension is not in the checked Namecheap list. There is no price.';
  return 'That role is not in the checked Namecheap list. There is no price.';
}

/** One sentence per stored role for .com, .net, and .org, plus the fee note and the 5-year gap. */
export function registrarPageLines(): string[] {
  const lines: string[] = [];
  const when = `checked ${checked()}`;
  const porkbunWhen = `Porkbun was checked ${porkbunChecked()}`;
  for (const tld of ['com', 'net', 'org'] as const) {
    const row = NAMECHEAP[tld]!;
    const name = `.${tld}`;
    const first = porkbunRole(tld, 'registration');
    const renew = porkbunRole(tld, 'renewal');
    const transfer = porkbunRole(tld, 'transfer');
    const allIn = allInRenewal(row);
    lines.push(`Namecheap ${name} first-year sale: the first-year price you pay is ${money(row.register.pay)}. The regular first year is ${money(row.register.regular)}. The listed price does not include the $0.20 ICANN fee. Porkbun's first year for ${name} is ${money(first ?? 0)} and includes ICANN. From ${NAMECHEAP_DOMAINS} and ${PORKBUN_PAGE}, ${when}. ${porkbunWhen}.`);
    lines.push(`Namecheap ${name} regular first year: the regular registration is ${money(row.register.regular)} a year, without the $0.20 ICANN fee. The first-year price you pay is ${money(row.register.pay)}. Porkbun's first year for ${name} is ${money(first ?? 0)} and includes ICANN. From ${NAMECHEAP_DOMAINS} and ${PORKBUN_PAGE}, ${when}. ${porkbunWhen}.`);
    lines.push(`Namecheap ${name} renewal: the listed renewal is ${money(row.renew.pay)} a year, without the $0.20 ICANN fee. The all-in renewal is ${money(allIn)}, the listed price plus the ICANN fee. Porkbun's renewal for ${name} is ${money(renew ?? 0)} and includes ICANN. From ${NAMECHEAP_DOMAINS} and ${PORKBUN_PAGE}, ${when}. ${porkbunWhen}.`);
    lines.push(`Namecheap ${name} transfer: the transfer price you pay is ${money(row.transfer.pay)}. The regular transfer is ${money(row.transfer.regular)}. The listed price does not include the $0.20 ICANN fee. Porkbun's transfer for ${name} is ${money(transfer ?? 0)} and includes ICANN. From ${NAMECHEAP_DOMAINS} and ${PORKBUN_PAGE}, ${when}. ${porkbunWhen}.`);
    const gap = registrarQuote(`how much more does Namecheap cost than Porkbun to renew ${name} over 5 years, counting the ICANN fee`);
    if (gap) lines.push(`Namecheap ${name} five renewal years: ${gap.sentence}`);
  }
  lines.push(`Namecheap ICANN fee: ICANN charges a mandatory annual fee of $0.20. It is added to the listed price for .com, .net, and .org. .io and .ai are not on that list. From ${NAMECHEAP_ICANN_PAGE} and ${NAMECHEAP_DOMAINS}, ${when}.`);
  return lines;
}
