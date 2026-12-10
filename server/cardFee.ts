/**
 * Annual fees read from an issuer product page or its rates-and-fees disclosure.
 * A welcome bonus, an APR, and an issuer credit are not the fee.
 * An authorized-user fee is kept beside the primary fee and is not the offer price.
 */

import type { IssuerCard } from './issuerCatalog';
import { priceSlug, type CardFeeMeta, type PricePage } from '../shared/pricePage';

export interface ParsedCardFee {
  regular?: number;
  meta: CardFeeMeta;
  /** The fee was read from the agreement, not the marketing page. */
  fromDisclosure: boolean;
}

function visible(raw: string): string {
  return raw
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#174;|&reg;|®/g, ' ')
    .replace(/&#8224;|&#x2020;|†/g, ' ')
    .replace(/¤/g, ' ')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function feeAmount(raw: string): number | undefined {
  const amount = Number(raw.replace(/,/g, ''));
  if (!Number.isFinite(amount) || amount < 0 || amount >= 1000) return undefined;
  return amount;
}

/** "Account Fees / Annual / $95" in a card agreement. An APR line is not this fee. */
export function agreementAnnualFee(text: string): number | undefined {
  const flat = text.replace(/\s+/g, ' ');
  const match = flat.match(/Account Fees\s+Annual\s+\$(\d+(?:\.\d{2})?)/i);
  if (!match?.[1]) return undefined;
  return feeAmount(match[1]);
}

const NAME_STOP = new Set(['card', 'cards', 'credit', 'american', 'express', 'chase', 'citi', 'bank', 'cash', 'rewards']);

function introNear(text: string, match: RegExpMatchArray, names: readonly string[]): boolean {
  const at = match.index ?? 0;
  const window = text.slice(Math.max(0, at - 400), at + match[0].length);
  return namesProduct(window, names);
}

function namesProduct(text: string, names: readonly string[]): boolean {
  return names.some((name) => {
    const words = name.split(/\s+/).filter((word) => word.length > 3 && !NAME_STOP.has(word.toLowerCase()));
    const token = words[words.length - 1] ?? name;
    return new RegExp(`\\b${token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(text);
  });
}

function closedClause(text: string): string | undefined {
  const match = text.match(/no longer accepting applications for the (.{0,90}?) as of ([A-Z][a-z]+ \d{1,2}, \d{4})/i);
  if (!match?.[1] || !match[2]) return undefined;
  const product = match[1].replace(/\s+/g, ' ').replace(/\s+product\s*$/i, ' product').trim();
  return `Citi is no longer accepting applications for the ${product} as of ${match[2]}.`;
}

function pushAddon(meta: CardFeeMeta, amount: number, label: string): void {
  const addons = meta.addons ?? [];
  if (addons.some((item) => item.amount === amount && item.label === label)) return;
  addons.push({ amount, label });
  meta.addons = addons;
}

/** The annual fee this page states for the named card. Category navigation is ignored. */
export function parseCardFee(raw: string, names: readonly string[]): ParsedCardFee | undefined {
  let text = visible(raw);
  text = text.replace(/no annual fee\s*(?:\(\d+\)|\bopens\b|\bcards?\b|\bcredit cards?\b)/gi, ' ');
  text = text.replace(/credit cards with no annual fee/gi, ' ');
  const meta: CardFeeMeta = {};
  const closed = closedClause(text);
  if (closed) meta.closed = closed.replace(/\.$/, '');

  const intro = text.match(/\$(\d+(?:\.\d{2})?) introductory annual fee for the first year\. After that it will be \$(\d+(?:\.\d{2})?) per year/i)
    ?? text.match(/\$(\d+(?:\.\d{2})?) intro annual fee for the first year, then a \$(\d+(?:\.\d{2})?) annual fee/i);
  if (intro?.[1] && intro[2] && introNear(text, intro, names)) {
    const first = feeAmount(intro[1]);
    const then = feeAmount(intro[2]);
    if (first !== undefined && then !== undefined) {
      meta.intro = first;
      meta.introBasis = 'for the first year';
      return { regular: then, meta, fromDisclosure: false };
    }
  }

  const waivedYear = [...text.matchAll(/no annual fee for the first year[\s\S]{0,180}?after that, the annual fee is \$(\d+(?:\.\d{2})?)/gi)];
  const waivedNamed = waivedYear.find((match) => introNear(text, match, names));
  if (waivedNamed?.[1]) {
    const then = feeAmount(waivedNamed[1]);
    if (then !== undefined) {
      meta.intro = 0;
      meta.introBasis = 'for the first year';
      return { regular: then, meta, fromDisclosure: false };
    }
  }

  const waivedDollar = [...text.matchAll(/\$(\d+(?:\.\d{2})?) annual fee is waived for the first year/gi)];
  const waivedDollarNamed = waivedDollar.find((match) => introNear(text, match, names));
  if (waivedDollarNamed?.[1]) {
    const then = feeAmount(waivedDollarNamed[1]);
    if (then !== undefined) {
      meta.intro = 0;
      meta.introBasis = 'for the first year';
      return { regular: then, meta, fromDisclosure: false };
    }
  }

  const thisCard = [...text.matchAll(/annual fee for this credit card is \$(\d+(?:\.\d{2})?)\. However, this fee is waived for the first 12 months/gi)];
  if (thisCard.length === 1 && thisCard[0]?.[1]) {
    const then = feeAmount(thisCard[0][1]);
    if (then !== undefined) {
      meta.intro = 0;
      meta.introBasis = 'for the first 12 months';
      return { regular: then, meta, fromDisclosure: false };
    }
  }

  const thenBare = [...text.matchAll(/\$(\d+(?:\.\d{2})?) intro annual fee for the first year, then \$(\d+(?:\.\d{2})?)/gi)];
  const thenNamed = thenBare.find((match) => introNear(text, match, names));
  if (thenNamed?.[1] && thenNamed[2]) {
    const first = feeAmount(thenNamed[1]);
    const then = feeAmount(thenNamed[2]);
    if (first !== undefined && then !== undefined) {
      meta.intro = first;
      meta.introBasis = 'for the first year';
      return { regular: then, meta, fromDisclosure: false };
    }
  }

  const basic = text.match(/annual fee for the [\s\S]{0,90}?\$(\d+(?:\.\d{2})?)[\s\S]{0,24}?Basic Card/i);
  if (basic?.[1] && namesProduct(text.slice(Math.max(0, (basic.index ?? 0) - 80), (basic.index ?? 0) + basic[0].length), names)) {
    const amount = feeAmount(basic[1]);
    if (amount !== undefined) {
      meta.basic = true;
      const extraPlat = text.match(/annual fee each Additional[\s\S]{0,80}?\$(\d+(?:\.\d{2})?)/i);
      if (extraPlat?.[1]) {
        const addon = feeAmount(extraPlat[1]);
        if (addon !== undefined) pushAddon(meta, addon, 'for each additional Platinum Card');
      }
      const firstFive = text.match(/up to the first 5\) have a \$(\d+(?:\.\d{2})?) annual fee/i);
      if (firstFive?.[1]) {
        const addon = feeAmount(firstFive[1]);
        if (addon !== undefined) pushAddon(meta, addon, 'annual fee for the first 5 additional cards');
      }
      const sixth = text.match(/sixth or more Additional Card is \$(\d+(?:\.\d{2})?)/i);
      if (sixth?.[1]) {
        const addon = feeAmount(sixth[1]);
        if (addon !== undefined) pushAddon(meta, addon, 'annual fee for the sixth or more additional cards');
      }
      if (/no annual fee for Companion Platinum Cards/i.test(text)) meta.notes = ['no annual fee for Companion Platinum Cards'];
      return { regular: amount, meta, fromDisclosure: false };
    }
  }

  const chase = text.match(/\$(\d+(?:\.\d{2})?)\s+annual fee\b[^$]{0,80}\$(\d+(?:\.\d{2})?)\s+for each authorized user/i);
  if (chase?.[1] && chase[2]) {
    const amount = feeAmount(chase[1]);
    const addon = feeAmount(chase[2]);
    if (amount !== undefined && addon !== undefined) {
      pushAddon(meta, addon, 'for each authorized user');
      return { regular: amount, meta, fromDisclosure: false };
    }
  }

  const membership = text.match(/Annual Membership Fee\s+\$(\d+(?:\.\d{2})?)(?:[^$]{0,60}authorized user:\s*\$(\d+(?:\.\d{2})?))?/i);
  if (membership?.[1]) {
    const amount = feeAmount(membership[1]);
    if (amount !== undefined) {
      if (membership[2]) {
        const addon = feeAmount(membership[2]);
        if (addon !== undefined) pushAddon(meta, addon, 'for each authorized user');
      }
      return { regular: amount, meta, fromDisclosure: true };
    }
  }

  const labeled = text.match(/Annual fee\s*[-–—:]\s*\$(\d+(?:\.\d{2})?)/i)
    ?? text.match(/\bAnnual Fee\s+\$(\d+(?:\.\d{2})?)/i)
    ?? text.match(/\$(\d+(?:\.\d{2})?)\s+annual fee\b/i);
  if (labeled?.[1]) {
    const at = labeled.index ?? 0;
    const before = text.slice(Math.max(0, at - 40), at);
    if (!/\b(?:additional|authorized|sixth)\b/i.test(before)) {
      const amount = feeAmount(labeled[1]);
      if (amount !== undefined) {
        if (/no authorized user fee/i.test(text)) meta.notes = [...(meta.notes ?? []), 'no authorized user fee'];
        return { regular: amount, meta, fromDisclosure: false };
      }
    }
  }

  if (/Annual fee\s*[-–—:]\s*None\b/i.test(text) || /does not charge an annual fee/i.test(text) || /there is no annual fee/i.test(text) || /has no annual fee/i.test(text) || /\$0\s+annual fee\b/i.test(text) || /\bno annual fee\b/i.test(text)) {
    if (/no authorized user fee/i.test(text)) meta.notes = [...(meta.notes ?? []), 'no authorized user fee'];
    return { regular: 0, meta, fromDisclosure: false };
  }

  if (meta.closed) return { meta, fromDisclosure: false };
  return undefined;
}

export interface ForeignFee {
  /** Words that follow "foreign transaction fee is". */
  phrase: string;
}

function cleanIssuerUrl(url: string): string {
  const parsed = new URL(url);
  parsed.search = '';
  parsed.hash = '';
  return parsed.toString();
}

/**
 * The foreign-transaction fee a pricing table or product sentence states.
 * A category link such as "No Foreign Transaction Fee (32)" is not this fee.
 * An empty percentage span is not a percent.
 */
export function parseForeignFee(raw: string): ForeignFee | undefined {
  const text = visible(raw);
  const chase = text.match(/Foreign Transactions\s+(None|\d+(?:\.\d+)?%\s+of the amount of each transaction in U\.S\. dollars)/i);
  if (chase?.[1]) {
    return { phrase: /^none$/i.test(chase[1]) ? 'none' : chase[1].replace(/\s+/g, ' ') };
  }
  const amexAgreement = text.match(/Foreign Transaction:\s*(\d+(?:\.\d+)?)%\s+of the converted U\.S\. dollar amount/i);
  if (amexAgreement?.[1]) return { phrase: `${amexAgreement[1]}% of the converted U.S. dollar amount` };
  const wellsTerms = text.match(/Foreign Transaction\s+(\d+(?:\.\d+)?)%\s+of each transaction converted to U\.S\. dollars/i);
  if (wellsTerms?.[1]) return { phrase: `${wellsTerms[1]}% of each transaction converted to U.S. dollars` };
  const amexFaq = text.match(/charges a foreign transaction fee of (\d+(?:\.\d+)?)%\s+on each transaction after conversion to U\.S\. dollars/i);
  if (amexFaq?.[1]) return { phrase: `${amexFaq[1]}% on each transaction after conversion to U.S. dollars` };
  const wellsFaq = text.match(/There is a (\d+(?:\.\d+)?)% fee for each foreign transaction amount converted to U\.S\. dollars/i);
  if (wellsFaq?.[1]) return { phrase: `${wellsFaq[1]}% for each foreign transaction amount converted to U.S. dollars` };
  if (/Fee for foreign purchases\s*[-–—]\s*None\b/i.test(text)) return { phrase: 'none' };
  const loose = /no foreign transaction fees?/gi;
  for (const match of text.matchAll(loose)) {
    const at = match.index ?? 0;
    const before = text.slice(Math.max(0, at - 48), at);
    const after = text.slice(at, at + match[0].length + 24);
    const around = `${before} ${after}`;
    if (/\bopens\b/i.test(before) || /\(\d+\)/.test(after) || /\bcredit cards\b/i.test(around)) continue;
    return { phrase: 'none' };
  }
  return undefined;
}

export interface ParsedApr {
  purchaseIntroRate?: string;
  purchaseIntroMonths?: number;
  purchaseIntroNone: boolean;
  purchaseMin: string;
  purchaseMax: string;
  cashAdvance: string;
  cashAdvanceIntroNone: boolean;
  penaltyUpTo?: string;
}

/**
 * Purchase, cash advance, and penalty APR from a Chase pricing-and-terms page.
 * The purchase row stops before Balance Transfer. A cash-advance fee line is not an APR.
 */
export function parseApr(raw: string): ParsedApr | undefined {
  const text = visible(raw);
  const purchase = text.match(/Purchase Annual Percentage Rate \(APR\)\s+(?:(0%)\s+Intro APR for the first (\d+) months that your Account is open\.\s+After that,\s+)?(\d+\.\d+)%\s+to\s+(\d+\.\d+)%/i);
  if (!purchase?.[3] || !purchase[4]) return undefined;
  if (/Balance Transfer/i.test(purchase[0])) return undefined;
  const introRate = purchase[1];
  const months = purchase[2] ? Number(purchase[2]) : undefined;
  if (Boolean(introRate) !== Boolean(months)) return undefined;
  const cash = text.match(/Cash Advance APR\s+(\d+\.\d+)%/i);
  if (!cash?.[1]) return undefined;
  const cashAt = cash.index ?? 0;
  if (/Intro APR/i.test(text.slice(cashAt, cashAt + 80))) return undefined;
  const penalty = text.match(/Penalty APR and When It Applies Up to\s+(\d+\.\d+)%/i);
  return {
    purchaseIntroRate: introRate,
    purchaseIntroMonths: months,
    purchaseIntroNone: !introRate,
    purchaseMin: purchase[3],
    purchaseMax: purchase[4],
    cashAdvance: cash[1],
    cashAdvanceIntroNone: true,
    penaltyUpTo: penalty?.[1],
  };
}

/** The Pricing & Terms link on this card's page. A comparison card's file is not it. */
export function pricingTermsHref(html: string): string | undefined {
  const found = new Set<string>();
  const re = /<a\b[^>]*href="(https:\/\/sites\.chase\.com\/services\/creatives\/pricingandterms\.html\/content\/dam\/pricingandterms\/LGC\d+\.html)"[^>]*>[\s\S]{0,160}?Pricing\s*(?:&amp;|&)\s*Terms/gi;
  for (const match of html.matchAll(re)) {
    if (match[1]) found.add(match[1]);
  }
  if (found.size !== 1) return undefined;
  return [...found][0];
}

/** A price page for one card. Nothing is stored when the issuer did not state the fee. */
export function pageFromCardFee(card: IssuerCard, html: string, checked: string, agreement?: string, rates?: string): PricePage | undefined {
  if (card.retired) return undefined;
  const parsed = parseCardFee(html, card.names);
  let regular = parsed?.regular;
  let meta = parsed?.meta ?? {};
  let url = card.url;
  if (regular === undefined && agreement && card.disclosure) {
    const fee = agreementAnnualFee(agreement);
    if (fee === undefined) return undefined;
    regular = fee;
    meta = parsed?.meta.closed ? { closed: parsed.meta.closed } : {};
    url = card.disclosure;
  }
  const foreignSource = card.rates ? rates : card.ftf ? html : undefined;
  const foreign = foreignSource ? parseForeignFee(foreignSource) : undefined;
  if (foreign) meta.foreign = { phrase: foreign.phrase, url: cleanIssuerUrl(card.rates ?? card.url) };
  if (rates && card.rates) {
    const apr = parseApr(rates);
    const linked = pricingTermsHref(html);
    const sameFile = !linked || cleanIssuerUrl(linked) === cleanIssuerUrl(card.rates);
    if (apr && sameFile) meta.apr = { ...apr, url: cleanIssuerUrl(card.rates) };
  }
  if (regular === undefined && meta.closed) {
    const slug = priceSlug(card.names[0] ?? card.id, 'annual fee');
    if (!slug) return undefined;
    return {
      slug,
      product: card.names[0] ?? card.id,
      plan: 'annual fee',
      amount: 0,
      period: 'year',
      vendorUrl: url,
      checked,
      card: { ...meta, unpriced: true },
    };
  }
  if (regular === undefined) return undefined;
  const slug = priceSlug(card.names[0] ?? card.id, 'annual fee');
  if (!slug) return undefined;
  return {
    slug,
    product: card.names[0] ?? card.id,
    plan: 'annual fee',
    amount: regular,
    period: 'year',
    vendorUrl: url,
    checked,
    card: meta,
  };
}
