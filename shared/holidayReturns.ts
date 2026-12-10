import { figuresIn } from './ground';

/** Read on 2026-12-10 from the retailer page. A date or fee is stored only when that page states it. */
export const RETURN_CHECKED = '2026-12-10';

const WALMART = 'https://corporate.walmart.com/askwalmart/what-is-walmarts-holiday-return-policy';
const AMAZON = 'https://www.aboutamazon.com/news/retail/amazon-holiday-return-policy';
const TARGET = 'https://www.target.com/help/articles/holiday-help/holiday-help-faqs';
const MACYS = 'https://www.macys.com/customer-service/articles/macys-holiday-2026-return-policy';
const BESTBUY = 'https://www.bestbuy.com/site/help-topics/return-exchange-policy/pcmcat260800050014.c?id=pcmcat260800050014';

const WALMART_QUOTE = 'Most eligible items purchased in a Walmart store or on Walmart.com from October 1, 2026 through December 31, 2026 qualify for an extended holiday return period through January 31, 2027. Some exceptions apply. Participation by Marketplace sellers may vary.';
const AMAZON_WINDOW = 'For the 2026 holiday season, most items purchased between November 1 and December 31 can be returned until January 31, 2027.';
const AMAZON_APPLE = 'Apple-branded products purchased during this period have a slightly shorter window, with returns accepted through January 15, 2027.';
const AMAZON_UPDATED = 'Updated: December 04, 2026';
const TARGET_PURCHASE = 'For qualifying purchases, we’re giving guests extra time to return purchases made between November 1 and December 24, 2026 . The return window begins December 26, 2026 .';
const TARGET_ELECTRONICS = 'Electronics & Entertainment items (excluding Apple and Beats): You’ll have 30 days from December 26 to make a return - items must be returned by January 24, 2027.';
const TARGET_APPLE = 'Apple & Beats products and mobile phones (unlocked or pre-paid): You’ll have 14 days from December 26 to make a return - items must be returned by January 8, 2027.';
const TARGET_PLUS = 'Most Target Plus™ items (excluding seasonal holiday décor) will have 30 days from December 26 to make a return - items must be returned by January 24, 2027.';
const MACYS_WINDOW = 'Effective on purchases starting\u00a0October 5, 2026 to December 31, 2026\u00a0most merchandise purchased at Macy\'s or macys.com will be accepted for an extended return period until\u00a0January 31, 2027.';
const MACYS_DYSON = 'Items sold by\u00a0Dyson\u00a0and\u00a0Mac Duggal\u00a0are excluded from the extended Holiday Return window and remain eligible to return up to 30 days of purchase.';
const BESTBUY_WINDOW = 'Purchases made Oct. 30 through Dec. 31 have an extended return period through Jan. 15, 2027, excluding items purchased with a third-party contract (e.g., activatable devices [cell phones, cellular tablets, mobile hotspots, cellular wearables] and AppleCare+ plans, etc.), and holiday decorations (e.g., artificial trees, lights, decorations, etc.).';
const BESTBUY_MOST = 'Most Best Buy purchases Jan. 15, 2027';
const BESTBUY_DECOR = 'Holiday decorations 15 days';
const BESTBUY_ACTIVE = 'Activatable devices* 14 days';
const BESTBUY_VERIZON = 'Verizon activatable devices have a 30-day return period for all customers.';
const BESTBUY_MEMBER = 'Purchases made Oct. 30 - Dec. 3, 2026: Jan. 31, 2027 Purchases on, or after, Dec. 4, 2026: 60 days';

export type ReturnPart = 'purchase' | 'begins' | 'last' | 'exception';

export interface ReturnFact {
  id: string;
  retailer: string;
  part: ReturnPart;
  needle: RegExp;
  detail: string;
  quote: string;
  url: string;
}

export const RETURN_FACTS: ReturnFact[] = [
  {
    id: 'walmart-purchase',
    retailer: 'Walmart',
    part: 'purchase',
    needle: /october 1|purchase window|purchased from|bought from/,
    detail: 'Walmart says most eligible items purchased in a Walmart store or on Walmart.com from October 1, 2026 through December 31, 2026 qualify for an extended holiday return period.',
    quote: WALMART_QUOTE,
    url: WALMART,
  },
  {
    id: 'walmart-last',
    retailer: 'Walmart',
    part: 'last',
    needle: /january 31|last return|return until|returned through/,
    detail: 'Walmart says the extended holiday return period runs through January 31, 2027.',
    quote: WALMART_QUOTE,
    url: WALMART,
  },
  {
    id: 'walmart-exception',
    retailer: 'Walmart',
    part: 'exception',
    needle: /exception|marketplace/,
    detail: 'Some exceptions apply. Participation by Marketplace sellers may vary.',
    quote: WALMART_QUOTE,
    url: WALMART,
  },
  {
    id: 'amazon-purchase',
    retailer: 'Amazon',
    part: 'purchase',
    needle: /november 1|purchased between|bought between|purchase window/,
    detail: 'Amazon says most items purchased between November 1 and December 31 are in the 2026 holiday return window.',
    quote: AMAZON_WINDOW,
    url: AMAZON,
  },
  {
    id: 'amazon-last',
    retailer: 'Amazon',
    part: 'last',
    needle: /january 31|returned until|most items can be returned|most items bought/,
    detail: 'Amazon says most items can be returned until January 31, 2027.',
    quote: AMAZON_WINDOW,
    url: AMAZON,
  },
  {
    id: 'amazon-apple',
    retailer: 'Amazon',
    part: 'exception',
    needle: /apple/,
    detail: 'Amazon says Apple-branded products purchased during this period have returns accepted through January 15, 2027.',
    quote: AMAZON_APPLE,
    url: AMAZON,
  },
  {
    id: 'amazon-updated',
    retailer: 'Amazon',
    part: 'exception',
    needle: /updated|december 04|december 4, 2026/,
    detail: 'Amazon’s holiday return policy page says Updated: December 04, 2026.',
    quote: AMAZON_UPDATED,
    url: AMAZON,
  },
  {
    id: 'target-purchase',
    retailer: 'Target',
    part: 'purchase',
    needle: /november 1|december 24|purchases made|purchase window/,
    detail: 'Target says guests get extra time to return purchases made between November 1 and December 24, 2026.',
    quote: TARGET_PURCHASE,
    url: TARGET,
  },
  {
    id: 'target-begins',
    retailer: 'Target',
    part: 'begins',
    needle: /begins|december 26/,
    detail: 'Target says the return window begins December 26, 2026.',
    quote: TARGET_PURCHASE,
    url: TARGET,
  },
  {
    id: 'target-electronics',
    retailer: 'Target',
    part: 'last',
    needle: /electronics|entertainment/,
    detail: 'Target says Electronics & Entertainment items, excluding Apple and Beats, must be returned by January 24, 2027.',
    quote: TARGET_ELECTRONICS,
    url: TARGET,
  },
  {
    id: 'target-apple',
    retailer: 'Target',
    part: 'exception',
    needle: /apple|beats|mobile phone/,
    detail: 'Target says Apple & Beats products and mobile phones (unlocked or pre-paid) must be returned by January 8, 2027.',
    quote: TARGET_APPLE,
    url: TARGET,
  },
  {
    id: 'target-plus',
    retailer: 'Target',
    part: 'exception',
    needle: /target plus|décor|decor|seasonal holiday/,
    detail: 'Target says most Target Plus items, excluding seasonal holiday décor, must be returned by January 24, 2027.',
    quote: TARGET_PLUS,
    url: TARGET,
  },
  {
    id: 'macys-purchase',
    retailer: "Macy's",
    part: 'purchase',
    needle: /october 5|purchases starting|purchase window/,
    detail: "Macy's says the extended return is effective on purchases starting October 5, 2026 to December 31, 2026.",
    quote: MACYS_WINDOW,
    url: MACYS,
  },
  {
    id: 'macys-last',
    retailer: "Macy's",
    part: 'last',
    needle: /january 31|most merchandise|accepted for an extended/,
    detail: "Macy's says most merchandise will be accepted for an extended return period until January 31, 2027.",
    quote: MACYS_WINDOW,
    url: MACYS,
  },
  {
    id: 'macys-dyson',
    retailer: "Macy's",
    part: 'exception',
    needle: /dyson|mac duggal/,
    detail: "Macy's says items sold by Dyson and Mac Duggal are excluded from the extended Holiday Return window and remain eligible to return up to 30 days of purchase.",
    quote: MACYS_DYSON,
    url: MACYS,
  },
  {
    id: 'bestbuy-purchase',
    retailer: 'Best Buy',
    part: 'purchase',
    needle: /oct\. 30 through|october 30|purchase dates|purchases made oct/,
    detail: 'Best Buy says purchases made Oct. 30 through Dec. 31 have an extended return period.',
    quote: BESTBUY_WINDOW,
    url: BESTBUY,
  },
  {
    id: 'bestbuy-last',
    retailer: 'Best Buy',
    part: 'last',
    needle: /jan\. 15|january 15|most best buy purchases|most purchases/,
    detail: 'Best Buy says most Best Buy purchases have a last day of Jan. 15, 2027.',
    quote: `${BESTBUY_WINDOW} ${BESTBUY_MOST}`,
    url: BESTBUY,
  },
  {
    id: 'bestbuy-decor',
    retailer: 'Best Buy',
    part: 'exception',
    needle: /decoration|artificial tree|15 days/,
    detail: 'Best Buy lists holiday decorations at 15 days and excludes them from the extended return period through Jan. 15, 2027.',
    quote: `${BESTBUY_WINDOW} ${BESTBUY_DECOR}`,
    url: BESTBUY,
  },
  {
    id: 'bestbuy-active',
    retailer: 'Best Buy',
    part: 'exception',
    needle: /activatable|verizon|applecare|14 days/,
    detail: 'Best Buy lists activatable devices at 14 days. Verizon activatable devices have a 30-day return period for all customers. The extended period excludes activatable devices and AppleCare+ plans.',
    quote: `${BESTBUY_WINDOW} ${BESTBUY_ACTIVE} ${BESTBUY_VERIZON}`,
    url: BESTBUY,
  },
  {
    id: 'bestbuy-member',
    retailer: 'Best Buy',
    part: 'exception',
    needle: /my best buy plus|best buy total|60 days|dec\. 4|december 4/,
    detail: 'Best Buy says My Best Buy Plus and My Best Buy Total member purchases made Oct. 30 - Dec. 3, 2026 have a last day of Jan. 31, 2027. Purchases on, or after, Dec. 4, 2026 have 60 days.',
    quote: BESTBUY_MEMBER,
    url: BESTBUY,
  },
];

const RETAILERS: { name: string; pattern: RegExp }[] = [
  { name: 'Walmart', pattern: /walmart/ },
  { name: 'Amazon', pattern: /amazon/ },
  { name: "Macy's", pattern: /macy/ },
  { name: 'Best Buy', pattern: /best buy|bestbuy/ },
  { name: 'Target', pattern: /target/ },
];

function needleScore(needle: RegExp, text: string): number {
  const match = text.match(needle);
  return match?.[0]?.length ?? 0;
}

/** The one return fact the question names. Two facts that match equally stay unanswered here. */
export function returnFactsFor(query: string): ReturnFact[] {
  const text = query.toLowerCase();
  if (!/\breturns?\b/.test(text)) return [];
  const named = RETAILERS.filter((retailer) => retailer.pattern.test(text));
  if (named.length !== 1) return [];
  const scored = RETURN_FACTS
    .filter((fact) => fact.retailer === named[0]!.name)
    .map((fact) => ({ fact, score: needleScore(fact.needle, text) }))
    .filter((row) => row.score > 0);
  const top = scored.reduce((best, row) => Math.max(best, row.score), 0);
  const hits = scored.filter((row) => row.score === top).map((row) => row.fact);
  return hits.length === 1 ? hits : [];
}

export function returnAsk(query: string): boolean {
  return returnFactsFor(query).length === 1;
}

export interface ReturnDocument {
  question: string;
  answer: string;
  quote: string;
  url: string;
}

/** The question, the sentence that answers it, the verbatim quote, and the full source URL. */
export function returnDocument(query: string): ReturnDocument | undefined {
  const fact = returnFactsFor(query)[0];
  if (!fact) return undefined;
  return {
    question: query.trim(),
    answer: fact.detail,
    quote: fact.quote,
    url: fact.url,
  };
}

export interface ReturnQuote {
  id: string;
  plan: string;
  sentence: string;
  url: string;
  snapshot: string;
}

export function returnQuote(query: string): ReturnQuote {
  const fact = returnFactsFor(query)[0];
  return {
    id: fact?.id ?? 'none',
    plan: fact ? `${fact.retailer} ${fact.part}` : '',
    sentence: fact?.detail ?? '',
    url: fact?.url ?? WALMART,
    snapshot: fact?.quote ?? '',
  };
}

export function returnPageLines(): string[] {
  return RETURN_FACTS.map((fact) => fact.detail);
}

const PART_LABEL: Record<ReturnPart, string> = {
  purchase: 'Purchase window',
  begins: 'Return window begins',
  last: 'Last return day',
  exception: 'Exceptions',
};

export function returnPartLabel(part: ReturnPart): string {
  return PART_LABEL[part];
}

/** Figures in a return sentence that the stored quote does not contain. */
export function unquotedReturnFigures(): string[] {
  const missing: string[] = [];
  for (const fact of RETURN_FACTS) {
    for (const figure of figuresIn(fact.detail)) {
      if (!fact.quote.toLowerCase().includes(figure.toLowerCase())) missing.push(`${fact.id}:${figure}`);
    }
  }
  return missing;
}
