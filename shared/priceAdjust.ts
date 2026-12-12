import { figuresIn } from './ground';
import { parsePurchaseDate } from './holidayReturns';

/** Read on 2026-12-11 from each retailer's own page. A window is stored only when that page states it. */
export const ADJUST_CHECKED = '2026-12-11';

const TARGET = 'https://www.target.com/help/articles/policies-guidelines/price-match-guarantee';
const MACYS = 'https://www.macys.com/customer-service/articles/how-can-i-get-a-price-adjustment';
const BESTBUY = 'https://www.bestbuy.com/site/help-topics/price-match-guarantee/pcmcat290300050002.c?id=pcmcat290300050002';
const WALMART = 'https://corporate.walmart.com/askwalmart/does-walmart-price-match';
const AMAZON = 'https://www.amazon.com/gp/help/customer/display.html?nodeId=G9EAYKPV5YYDB8P7';
const COSTCO = 'https://customerservice.costco.com/app/answers/detail/a_id/628/~/price-adjustment-policy';

const TARGET_HOLIDAY = 'Starting November 1, 2026, if you purchase an item in store or online and the price goes lower at Target on or before December 24, 2026, you can request a price match.';
const TARGET_RANGE = 'You purchase an eligible item and the price goes lower between November 1, 2026 and December 24, 2026.';
const TARGET_FOURTEEN = 'It may qualify if it\u2019s an eligible Target product purchased today, or in the last 14-days if purchased before November 1, 2026, or after December 24, 2026.';
const MACYS_HOLIDAY = 'Any eligible item purchased between November 12 and December 24, 2026, qualifies for a price adjustment if our price drops at any time through December 24, 2026.';
const MACYS_STANDARD = 'Outside of the holiday season, you may request a price adjustment if the price of an eligible item drops within 10 days of your order date.';
const BESTBUY_HOLIDAY = 'Most products purchased at Best Buy between Oct. 30 and Dec. 31 can be price matched through Jan. 15 with Best Buy\u2019s Holiday Price Match Guarantee.';
const BESTBUY_PERIOD = 'If we lower our in-store, online or app price during the return and exchange period, we will match our lower price, upon request.';
const WALMART_STORE = 'For items purchased in a Walmart U.S. store, we will match the price of the identical item advertised on Walmart.com.';
const WALMART_WEB = 'As a result, we do not offer any price matching for items offered on our website, prices offered by competitors, prices for items previously purchased on Walmart.com that have since decreased in price, prices available through Marketplace or offered by third-party sellers, and items offered in our Walmart stores or Neighborhood Markets.';
const AMAZON_NONE = 'As a result, we don\'t offer price matching compensation.';
const COSTCO_THIRTY = 'For members other than resellers, purchases that reduce in price within 30 days of the date of purchase are eligible for a price match.';
const COSTCO_OTHERS = 'Costco does not price match with other businesses or retailers.';
/** Read on 2026-12-12 from the Costco.com price-match page. */
export const COSTCO_ADJUST_CHECKED = 'December 12, 2026';

export interface AdjustFact {
  retailer: string;
  quotes: string[];
  url: string;
  /** The day this page was read. Shown only when set. */
  checked?: string;
}

export const ADJUST_FACTS: AdjustFact[] = [
  { retailer: 'Target', quotes: [TARGET_HOLIDAY, TARGET_RANGE, TARGET_FOURTEEN], url: TARGET },
  { retailer: "Macy's", quotes: [MACYS_HOLIDAY, MACYS_STANDARD], url: MACYS },
  { retailer: 'Best Buy', quotes: [BESTBUY_HOLIDAY, BESTBUY_PERIOD], url: BESTBUY },
  { retailer: 'Walmart', quotes: [WALMART_STORE, WALMART_WEB], url: WALMART },
  { retailer: 'Amazon', quotes: [AMAZON_NONE], url: AMAZON },
  { retailer: 'Costco', quotes: [COSTCO_THIRTY, COSTCO_OTHERS], url: COSTCO, checked: COSTCO_ADJUST_CHECKED },
];

const RETAILERS: { name: string; pattern: RegExp }[] = [
  { name: 'Walmart', pattern: /walmart/ },
  { name: 'Amazon', pattern: /amazon/ },
  { name: "Macy's", pattern: /macy/ },
  { name: 'Best Buy', pattern: /best buy|bestbuy/ },
  { name: 'Target', pattern: /target/ },
  { name: 'Costco', pattern: /\bcostco\b/ },
];

export interface AdjustLookup {
  retailer: string;
  date: string;
  covered: boolean;
  answer: string;
  quote: string;
  url: string;
}

function fact(retailer: string): AdjustFact | undefined {
  return ADJUST_FACTS.find((item) => item.retailer === retailer);
}

function monthDay(iso: string): number {
  return Number(iso.slice(5, 7)) * 100 + Number(iso.slice(8, 10));
}

/** Whether the stored window covers the purchase date, and the last day the page states. */
export function lookupPriceAdjust(retailer: string, iso: string): AdjustLookup | undefined {
  const row = fact(retailer);
  if (!row || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return undefined;
  const quote = row.quotes.join('\n');
  const url = row.url;
  if (retailer === 'Target') {
    const holiday = iso >= '2026-11-01' && iso <= '2026-12-24';
    return {
      retailer, date: iso, covered: true, quote, url,
      answer: holiday ? TARGET_HOLIDAY : TARGET_FOURTEEN,
    };
  }
  if (retailer === "Macy's") {
    const holiday = iso >= '2026-11-12' && iso <= '2026-12-24';
    return {
      retailer, date: iso, covered: true, quote, url,
      answer: holiday ? MACYS_HOLIDAY : MACYS_STANDARD,
    };
  }
  if (retailer === 'Best Buy') {
    const day = monthDay(iso);
    const holiday = day >= 1030 && day <= 1231;
    return {
      retailer, date: iso, covered: holiday, quote, url,
      answer: holiday
        ? BESTBUY_HOLIDAY
        : `Best Buy's price match page does not state a day count for that date. ${BESTBUY_PERIOD}`,
    };
  }
  if (retailer === 'Walmart') {
    return {
      retailer, date: iso, covered: false, quote, url,
      answer: `Walmart's page does not state a last day to ask. ${WALMART_STORE} ${WALMART_WEB}`,
    };
  }
  if (retailer === 'Amazon') {
    return {
      retailer, date: iso, covered: false, quote, url,
      answer: `Amazon's pricing page does not state a price-adjustment window. ${AMAZON_NONE}`,
    };
  }
  if (retailer === 'Costco') {
    return { retailer, date: iso, covered: true, quote, url, answer: COSTCO_THIRTY };
  }
  return undefined;
}

/** A price change after purchase. A holiday word does not make this a return question. */
export function priceChangeAsk(query: string): boolean {
  return /price[\s-]+(?:match|adjustment|adjust|drops?)|\bprice drop\b|lowers? the price|refund the difference|difference back/i.test(query);
}

/** The stored fact when the question names no purchase day. */
function standingAdjust(retailer: string): AdjustLookup | undefined {
  const row = fact(retailer);
  if (!row) return undefined;
  const quote = row.quotes.join('\n');
  const url = row.url;
  if (retailer === 'Target') return { retailer, date: 'standing', covered: true, quote, url, answer: TARGET_HOLIDAY };
  if (retailer === "Macy's") return { retailer, date: 'standing', covered: true, quote, url, answer: `${MACYS_HOLIDAY} ${MACYS_STANDARD}` };
  if (retailer === 'Best Buy') return { retailer, date: 'standing', covered: true, quote, url, answer: BESTBUY_HOLIDAY };
  if (retailer === 'Walmart') return { retailer, date: 'standing', covered: true, quote, url, answer: WALMART_STORE };
  if (retailer === 'Amazon') return { retailer, date: 'standing', covered: false, quote, url, answer: AMAZON_NONE };
  if (retailer === 'Costco') return { retailer, date: 'standing', covered: true, quote, url, answer: COSTCO_THIRTY };
  return undefined;
}

/** A price-adjustment question for one retailer. A purchase day uses that day's stored window. */
export function priceAdjustFromQuery(query: string): AdjustLookup | undefined {
  if (!priceChangeAsk(query)) return undefined;
  const named = RETAILERS.filter((retailer) => retailer.pattern.test(query.toLowerCase()));
  if (named.length !== 1) return undefined;
  const retailer = named[0]?.name;
  if (!retailer) return undefined;
  const date = parsePurchaseDate(query);
  if (date) return lookupPriceAdjust(retailer, date);
  return standingAdjust(retailer);
}

/** The same stored quotes and URLs as the price-adjust page. */
export function priceAdjustMarkdown(): string {
  const articles = ADJUST_FACTS.map((row) => {
    const standing = lookupPriceAdjust(row.retailer, '2026-01-15');
    const lead = standing?.answer ?? '';
    const checked = row.checked ? ['', `Checked ${row.checked}.`] : [];
    return [`## ${row.retailer}`, '', lead, '', ...row.quotes.map((quote) => `> ${quote}`), ...checked, '', row.url].join('\n');
  });
  return [
    '# Price adjustment',
    '',
    'Whether the retailer page states a price-adjustment window, and the last day it states.',
    '',
    articles.join('\n\n'),
    '',
    '[Holiday return windows](/returns)',
    '',
    '[Retail sales](/deals)',
    '',
  ].join('\n');
}

/** Figures in a lookup answer that the stored quote does not contain. */
export function unquotedAdjustFigures(answer: string, quote: string): string[] {
  const hay = quote.toLowerCase();
  return figuresIn(answer).filter((figure) => !hay.includes(figure.toLowerCase()));
}
