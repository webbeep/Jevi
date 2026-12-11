import { figuresIn } from './ground';
import { parsePurchaseDate } from './holidayReturns';

/** Read on 2026-12-11 from each retailer's own page. A window is stored only when that page states it. */
export const ADJUST_CHECKED = '2026-12-11';

const TARGET = 'https://www.target.com/help/articles/policies-guidelines/price-match-guarantee';
const MACYS = 'https://www.macys.com/customer-service/articles/how-can-i-get-a-price-adjustment';
const BESTBUY = 'https://www.bestbuy.com/site/help-topics/price-match-guarantee/pcmcat290300050002.c?id=pcmcat290300050002';
const WALMART = 'https://corporate.walmart.com/askwalmart/does-walmart-price-match';
const AMAZON = 'https://www.amazon.com/gp/help/customer/display.html?nodeId=G9EAYKPV5YYDB8P7';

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

export interface AdjustFact {
  retailer: string;
  quotes: string[];
  url: string;
}

export const ADJUST_FACTS: AdjustFact[] = [
  { retailer: 'Target', quotes: [TARGET_HOLIDAY, TARGET_RANGE, TARGET_FOURTEEN], url: TARGET },
  { retailer: "Macy's", quotes: [MACYS_HOLIDAY, MACYS_STANDARD], url: MACYS },
  { retailer: 'Best Buy', quotes: [BESTBUY_HOLIDAY, BESTBUY_PERIOD], url: BESTBUY },
  { retailer: 'Walmart', quotes: [WALMART_STORE, WALMART_WEB], url: WALMART },
  { retailer: 'Amazon', quotes: [AMAZON_NONE], url: AMAZON },
];

const RETAILERS: { name: string; pattern: RegExp }[] = [
  { name: 'Walmart', pattern: /walmart/ },
  { name: 'Amazon', pattern: /amazon/ },
  { name: "Macy's", pattern: /macy/ },
  { name: 'Best Buy', pattern: /best buy|bestbuy/ },
  { name: 'Target', pattern: /target/ },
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
  return undefined;
}

/** A price-adjustment question with one retailer and one purchase date. */
export function priceAdjustFromQuery(query: string): AdjustLookup | undefined {
  const text = query.toLowerCase();
  if (!/price[\s-]+(match|adjustment|adjust)/.test(text)) return undefined;
  const named = RETAILERS.filter((retailer) => retailer.pattern.test(text));
  if (named.length !== 1) return undefined;
  const date = parsePurchaseDate(query);
  const retailer = named[0]?.name;
  if (!date || !retailer) return undefined;
  return lookupPriceAdjust(retailer, date);
}

/** The same stored quotes and URLs as the price-adjust page. */
export function priceAdjustMarkdown(): string {
  const articles = ADJUST_FACTS.map((row) => {
    const standing = lookupPriceAdjust(row.retailer, '2026-01-15');
    const lead = standing?.answer ?? '';
    return [`## ${row.retailer}`, '', lead, '', ...row.quotes.map((quote) => `> ${quote}`), '', row.url].join('\n');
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
