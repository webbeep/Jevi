import { figuresIn } from './ground';

/** Read on 2026-12-10 from the retailer page. A date or fee is stored only when that page states it. */
export const RETURN_CHECKED = '2026-12-10';

/** Read on 2026-12-12 from the Loftie homepage. The date is that sentence. */
export const LOFTIE_RETURN_CHECKED = 'Dec 12, 2026';

export const LOFTIE_RETURN = {
  quote: 'Extended holiday returns: holiday orders can be returned through January 31, 2027',
  url: 'https://loftie.com/',
  detail: 'Loftie says holiday orders can be returned through January 31, 2027.',
} as const;

/** A Loftie return question. A lookalike name is not Loftie. */
export function loftieReturnAsk(query: string): boolean {
  if (!/\bloftie\b/i.test(query)) return false;
  const text = query.toLowerCase();
  if (/\breturns?\b/.test(text)) return true;
  return /\bholiday\b/.test(text) && /\b(?:deadline|last day)\b/.test(text);
}

/** Read on 2026-12-12 from Costco's return policy. No holiday date is stated on that page. */
export const COSTCO_RETURN_CHECKED = 'December 12, 2026';
export const COSTCO_RETURN_URL = 'https://customerservice.costco.com/app/answers/detail/a_id/1191';
export const COSTCO_RETURN_GENERAL = 'We guarantee your satisfaction on every product we sell, and will refund your purchase price*, with the following exceptions:';
export const COSTCO_RETURN_ELECTRONICS = 'Electronics: Costco will accept returns within 90 days (from the date the member received the merchandise) for Televisions, Projectors, Major Appliances (refrigerators above 10 cu. ft., freezers, ranges, cooktops, over-the-range and under-counter microwaves, range hoods, dishwashers, water heaters, washers and dryers), Computers, Touchscreen Tablets, Smart Wearable Devices, Cameras, Aerial Cameras (drones), Camcorders, MP3 players and Cellular Phones (return details will vary by carrier service contract).';

/** A Costco return question. A price drop is a price adjustment, not this policy. */
export function costcoReturnAsk(query: string): boolean {
  if (!/\bcostco\b/i.test(query)) return false;
  if (/price[\s-]+(?:match|adjustment|adjust|drops?)|\bprice drop\b|lowers? the price|refund the difference|difference back/i.test(query)) return false;
  return /\breturns?\b|\brefund\b/i.test(query);
}

/** Electronics use the 90-day sentence. Any other Costco return uses the guarantee the page states. */
export function costcoReturnAnswer(query: string): string {
  const text = query.toLowerCase();
  if (/\belectronics\b|\btelevisions?\b|\btvs?\b|\bcomputers?\b|\bphones?\b|\bappliances?\b/.test(text)) {
    return 'Costco will accept returns within 90 days (from the date the member received the merchandise).';
  }
  return `${COSTCO_RETURN_GENERAL} ${COSTCO_RETURN_ELECTRONICS}`;
}

/** The Loftie homepage sentence. The saved page quotes that sentence and no other brand. */
export function loftieDocument(query: string): ReturnDocument | undefined {
  if (!loftieReturnAsk(query)) return undefined;
  return {
    question: query.trim(),
    answer: LOFTIE_RETURN.detail,
    quote: LOFTIE_RETURN.quote,
    url: LOFTIE_RETURN.url,
  };
}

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

export type ReturnPart = 'purchase' | 'begins' | 'last' | 'exception' | 'fee';

/** The day the return-fee lines were read from the retailer pages. */
export const RETURN_FEE_CHECKED = 'Dec 11, 2026';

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
  {
    id: 'walmart-fee',
    retailer: 'Walmart',
    part: 'fee',
    needle: /return fee|restocking fee/,
    detail: 'Walmart’s holiday page does not state a return fee.',
    quote: WALMART_QUOTE,
    url: WALMART,
  },
  {
    id: 'amazon-fee',
    retailer: 'Amazon',
    part: 'fee',
    needle: /free returns|return fee|restocking fee/,
    detail: 'Amazon’s page says free returns are available at over 10,000 locations, and most need no box or label.',
    quote: 'Free returns are available at over 10,000 locations, and most need no box or label.',
    url: AMAZON,
  },
  {
    id: 'target-fee',
    retailer: 'Target',
    part: 'fee',
    needle: /return fee|restocking fee/,
    detail: 'Target’s holiday page does not state a return fee.',
    quote: TARGET_PURCHASE,
    url: TARGET,
  },
  {
    id: 'macys-fee',
    retailer: "Macy's",
    part: 'fee',
    needle: /return shipping|store returns are free|\$9\.99|return fee/,
    detail: 'Macy’s page says store returns are free. Star Reward members receive free return shipping. Non-Star Reward members are deducted a $9.99 return shipping fee plus tax, where applicable, from the refund.',
    quote: 'Store returns are free. Star Reward members receive free Return Shipping. Non-Star Reward members will be deducted a $9.99 Return Shipping fee plus tax, where applicable, from your refund.',
    url: MACYS,
  },
  {
    id: 'bestbuy-fee',
    retailer: 'Best Buy',
    part: 'fee',
    needle: /restocking|returns fee|\$45|return fee/,
    detail: 'Best Buy’s page lists a $45 returns fee for activatable devices (excluding prepaid phones) and 15% of the item purchase price for drones, digital cameras, camera lenses, camcorders (including action cameras), golf launch monitors, premium scooters, super scooters, mobility scooters, electric wheelchairs, leg and body recovery systems, projectors, projector screens, premium cold tubs, premium saunas, and special-order products. There is no restocking fee if the product is unopened, or if the purchase occurs in AL, CO, HI, IA, MS, OH, OK, SC and where prohibited by law. The restocking fee will be taxed in select states.',
    quote: 'Activatable devices (excluding prepaid phones) $45. Drones, digital cameras, camera lenses, camcorders (including action cameras), golf launch monitors, premium scooters, super scooters, mobility scooters, electric wheelchairs, leg and body recovery systems, projectors, projector screens, premium cold tubs, premium saunas, and special-order products 15% of item purchase price. There is no restocking fee if the product is unopened, or if the purchase occurs in: AL, CO, HI, IA, MS, OH, OK, SC and where prohibited by law. The restocking fee will be taxed in select states.',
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

interface PurchaseWindow {
  retailer: string;
  start: string;
  end: string;
}

/** Inclusive dates already stated on each holiday page. A date outside this range is not given a return day. */
const PURCHASE_WINDOWS: PurchaseWindow[] = [
  { retailer: 'Walmart', start: '2026-10-01', end: '2026-12-31' },
  { retailer: 'Amazon', start: '2026-11-01', end: '2026-12-31' },
  { retailer: 'Target', start: '2026-11-01', end: '2026-12-24' },
  { retailer: "Macy's", start: '2026-10-05', end: '2026-12-31' },
  { retailer: 'Best Buy', start: '2026-10-30', end: '2026-12-31' },
];

const MONTH_NUMBER: Record<string, number> = {
  january: 1, jan: 1, february: 2, feb: 2, march: 3, mar: 3, april: 4, apr: 4,
  may: 5, june: 6, jun: 6, july: 7, jul: 7, august: 8, aug: 8, september: 9, sep: 9, sept: 9,
  october: 10, oct: 10, november: 11, nov: 11, december: 12, dec: 12,
};

function isoDate(year: number, month: number, day: number): string | undefined {
  if (month < 1 || month > 12 || day < 1 || day > 31) return undefined;
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (utc.getUTCFullYear() !== year || utc.getUTCMonth() !== month - 1 || utc.getUTCDate() !== day) return undefined;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** A calendar date written in the question or sent as YYYY-MM-DD. */
export function parsePurchaseDate(text: string): string | undefined {
  const iso = text.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  if (iso) return isoDate(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  const spoken = text.match(/\b(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\.?\s+(\d{1,2}),?\s+(20\d{2})\b/i);
  if (!spoken) return undefined;
  const month = MONTH_NUMBER[spoken[1]!.toLowerCase()];
  if (!month) return undefined;
  return isoDate(Number(spoken[3]), month, Number(spoken[2]));
}

export interface PurchaseLookup {
  retailer: string;
  date: string;
  inside: boolean;
  answer: string;
  quote: string;
  url: string;
}

function statedDay(detail: string): string | undefined {
  const match = detail.match(/(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\.?\s+\d{1,2},?\s+\d{4}/);
  return match?.[0];
}

function possessive(retailer: string): string {
  return /['’]s$/i.test(retailer) ? retailer : `${retailer}'s`;
}

type NamedReturn = 'apple' | 'dyson' | 'activatable' | 'decor' | 'member' | 'electronics' | 'target-plus' | 'general';

/** The stored exception the question names. A basket, a radio, or a chair stays general. */
function namedReturn(retailer: string, query: string): NamedReturn {
  const text = query.toLowerCase();
  if (retailer === 'Amazon' && /\bapple\b|airpods|\biphone\b|\bipad\b|macbook|\bimac\b/.test(text)) return 'apple';
  if (retailer === "Macy's" && (/\bdyson\b/.test(text) || /mac duggal/.test(text))) return 'dyson';
  if (retailer === 'Best Buy' && (/\bverizon\b/.test(text) || /cell[-\s]?phones?/.test(text) || /activatable/.test(text) || /applecare/.test(text))) return 'activatable';
  if (retailer === 'Best Buy' && (/holiday decoration/.test(text) || /artificial tree/.test(text) || /\bdecorations?\b/.test(text))) return 'decor';
  if (retailer === 'Best Buy' && (/my best buy plus/.test(text) || /best buy total/.test(text))) return 'member';
  if (retailer === 'Target' && (/\bapple\b/.test(text) || /airpods/.test(text) || /\bbeats\b/.test(text) || /mobile phones?/.test(text) || /cell[-\s]?phones?/.test(text))) return 'apple';
  if (retailer === 'Target' && /target plus/.test(text)) return 'target-plus';
  if (retailer === 'Target' && (/electronics/.test(text) || /\bentertainment\b/.test(text))) return 'electronics';
  return 'general';
}

function factDetail(facts: readonly ReturnFact[], id: string): string {
  return facts.find((fact) => fact.id === id)?.detail ?? '';
}

const QUOTE_ABBREV = /(?:Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec|Mr|Mrs|Ms|Dr|St|vs|e\.g|etc)$/i;

/** One block for each stored sentence. A sentence that appears in more than one fact quote is kept once. */
function sentencesOfQuote(text: string): string[] {
  const input = text.replace(/\s+/g, ' ').trim();
  const parts: string[] = [];
  let start = 0;
  for (let i = 0; i < input.length; i++) {
    if (input[i] !== '.') continue;
    const before = input.slice(Math.max(0, i - 12), i);
    if (QUOTE_ABBREV.test(before)) continue;
    if (/\d$/.test(before) && /\d/.test(input[i + 1] ?? '')) continue;
    const next = input[i + 1];
    if (next !== undefined && next !== ' ') continue;
    parts.push(input.slice(start, i + 1).trim());
    start = i + 1;
  }
  const tail = input.slice(start).trim();
  if (tail) parts.push(tail);
  return parts.flatMap((part) => part.split(/(?<=\bdays) (?=[A-Z])/).map((piece) => piece.trim()).filter(Boolean));
}

/** One block for each stored sentence. A sentence that appears in more than one fact quote is kept once. */
export function distinctQuoteSentences(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const chunk of text.split('\n')) {
    for (const part of sentencesOfQuote(chunk)) {
      if (seen.has(part)) continue;
      seen.add(part);
      out.push(part);
    }
  }
  return out;
}

/** The last return day for the named item. A date the page does not give that item is not the lead. */
function purchaseAnswer(retailer: string, facts: readonly ReturnFact[], query: string): string {
  const kind = namedReturn(retailer, query);
  if (retailer === 'Amazon' && kind === 'apple') return `January 15, 2027. ${factDetail(facts, 'amazon-apple')}`;
  if (retailer === "Macy's" && kind === 'dyson') return factDetail(facts, 'macys-dyson');
  if (retailer === 'Best Buy' && kind === 'activatable') return factDetail(facts, 'bestbuy-active');
  if (retailer === 'Best Buy' && kind === 'decor') return factDetail(facts, 'bestbuy-decor');
  if (retailer === 'Best Buy' && kind === 'member') return factDetail(facts, 'bestbuy-member');
  if (retailer === 'Target' && kind === 'electronics') return `January 24, 2027. ${factDetail(facts, 'target-electronics')}`;
  if (retailer === 'Target' && kind === 'apple') return `January 8, 2027. ${factDetail(facts, 'target-apple')}`;
  if (retailer === 'Target' && kind === 'target-plus') return `January 24, 2027. ${factDetail(facts, 'target-plus')}`;
  if (retailer === 'Target' && !query.trim()) {
    return [
      factDetail(facts, 'target-electronics'),
      factDetail(facts, 'target-apple'),
      factDetail(facts, 'target-plus'),
      factDetail(facts, 'target-purchase'),
      factDetail(facts, 'target-begins'),
    ].filter(Boolean).join(' ');
  }
  if (retailer === 'Target') {
    return [factDetail(facts, 'target-purchase'), factDetail(facts, 'target-begins')].filter(Boolean).join(' ');
  }
  if (retailer === 'Best Buy') {
    const member = query.trim() ? '' : factDetail(facts, 'bestbuy-member');
    return [`${BESTBUY_MOST}.`, member, factDetail(facts, 'bestbuy-decor'), factDetail(facts, 'bestbuy-active')].filter(Boolean).join(' ');
  }
  const last = facts.filter((fact) => fact.part === 'last');
  const exceptions = facts.filter((fact) => fact.part === 'exception' && fact.id !== 'amazon-updated');
  const day = statedDay(last[0]?.detail ?? '');
  return [...(day ? [`${day}.`] : []), ...last.map((fact) => fact.detail), ...exceptions.map((fact) => fact.detail)].join(' ');
}

/** The last return day and the stored exceptions for a purchase date. Outside the stated window, no return day is invented. */
export function lookupPurchase(retailer: string, iso: string, query = ''): PurchaseLookup | undefined {
  const window = PURCHASE_WINDOWS.find((item) => item.retailer === retailer);
  const facts = RETURN_FACTS.filter((fact) => fact.retailer === retailer);
  if (!window || !facts.length || !isoDate(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)), Number(iso.slice(8, 10)))) return undefined;
  const quote = [...new Set(facts.map((fact) => fact.quote))].join('\n');
  const url = facts[0]?.url ?? '';
  const inside = iso >= window.start && iso <= window.end;
  if (!inside) {
    return {
      retailer,
      date: iso,
      inside: false,
      answer: `${possessive(retailer)} holiday page does not state a window for that date.`,
      quote,
      url,
    };
  }
  return { retailer, date: iso, inside: true, answer: purchaseAnswer(retailer, facts, query), quote, url };
}

/** A purchase-date return question. One retailer and one date, or no lookup. */
const PURCHASE_FACT: Record<string, string> = {
  Walmart: 'walmart-purchase',
  Amazon: 'amazon-purchase',
  Target: 'target-purchase',
  "Macy's": 'macys-purchase',
  'Best Buy': 'bestbuy-purchase',
};

/** A month and year with no day. A dated purchase stays on the day parser. */
export function parsePurchaseMonth(text: string): { year: number; month: number } | undefined {
  if (parsePurchaseDate(text)) return undefined;
  const match = text.match(/\b(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sept|sep|october|oct|november|nov|december|dec)\.?,?\s+(20\d{2})\b/i);
  const name = match?.[1]?.toLowerCase();
  const year = Number(match?.[2]);
  const month = name ? MONTH_NUMBER[name] : undefined;
  if (!month || !Number.isInteger(year)) return undefined;
  return { year, month };
}

function monthSpan(year: number, month: number): { start: string; end: string } | undefined {
  const start = isoDate(year, month, 1);
  const end = isoDate(year, month, new Date(Date.UTC(year, month, 0)).getUTCDate());
  if (!start || !end) return undefined;
  return { start, end };
}

type MonthCoverage = 'inside' | 'partial' | 'outside';

function monthCoverage(window: PurchaseWindow, start: string, end: string): MonthCoverage {
  if (end < window.start || start > window.end) return 'outside';
  if (start >= window.start && end <= window.end) return 'inside';
  return 'partial';
}

function retailerFacts(retailer: string): { facts: ReturnFact[]; quote: string; url: string } | undefined {
  const facts = RETURN_FACTS.filter((fact) => fact.retailer === retailer);
  const url = facts[0]?.url ?? '';
  if (!url) return undefined;
  return { facts, quote: facts.map((fact) => fact.quote).join('\n'), url };
}

/** A month that sits only partly in the window states the stored bounds and does not pick one last day. */
function lookupPurchaseMonth(retailer: string, year: number, month: number, query: string): PurchaseLookup | undefined {
  const window = PURCHASE_WINDOWS.find((row) => row.retailer === retailer);
  const span = monthSpan(year, month);
  const pack = retailerFacts(retailer);
  if (!window || !span || !pack) return undefined;
  const coverage = monthCoverage(window, span.start, span.end);
  if (coverage === 'outside') return undefined;
  const date = `${year}-${String(month).padStart(2, '0')}`;
  if (coverage === 'partial') {
    if (retailer === 'Target') {
      const answer = purchaseAnswer(retailer, pack.facts, '');
      if (!answer) return undefined;
      return { retailer, date, inside: true, answer, quote: pack.quote, url: pack.url };
    }
    const bounds = factDetail(pack.facts, PURCHASE_FACT[retailer] ?? '');
    if (!bounds) return undefined;
    return { retailer, date, inside: true, answer: bounds, quote: pack.quote, url: pack.url };
  }
  const itemQuery = retailer === 'Target' && namedReturn(retailer, query) === 'general' ? '' : query;
  const answer = purchaseAnswer(retailer, pack.facts, itemQuery);
  if (!answer) return undefined;
  return { retailer, date, inside: true, answer, quote: pack.quote, url: pack.url };
}

function policyAnswer(retailer: string, facts: readonly ReturnFact[]): string {
  const purchase = factDetail(facts, PURCHASE_FACT[retailer] ?? '');
  const lines = [purchase];
  if (retailer === 'Target') {
    lines.push(
      factDetail(facts, 'target-begins'),
      factDetail(facts, 'target-electronics'),
      factDetail(facts, 'target-apple'),
      factDetail(facts, 'target-plus'),
    );
  } else if (retailer === 'Amazon') {
    lines.push(factDetail(facts, 'amazon-last'), factDetail(facts, 'amazon-apple'));
  } else if (retailer === 'Walmart') {
    lines.push(factDetail(facts, 'walmart-last'), factDetail(facts, 'walmart-exception'));
  } else if (retailer === "Macy's") {
    lines.push(factDetail(facts, 'macys-last'), factDetail(facts, 'macys-dyson'));
  } else if (retailer === 'Best Buy') {
    lines.push(
      factDetail(facts, 'bestbuy-last'),
      factDetail(facts, 'bestbuy-decor'),
      factDetail(facts, 'bestbuy-active'),
      factDetail(facts, 'bestbuy-member'),
    );
  }
  return lines.filter(Boolean).join(' ');
}

function oneRetailer(query: string): string | undefined {
  const named = RETAILERS.filter((retailer) => retailer.pattern.test(query.toLowerCase()));
  if (named.length !== 1) return undefined;
  return named[0]?.name;
}

function etISO(now: Date): string | undefined {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const year = Number(parts.find((part) => part.type === 'year')?.value);
  const month = Number(parts.find((part) => part.type === 'month')?.value);
  const day = Number(parts.find((part) => part.type === 'day')?.value);
  return isoDate(year, month, day);
}

function shiftISO(iso: string, days: number): string | undefined {
  const [year, month, day] = iso.split('-').map(Number);
  if (!year || !month || !day) return undefined;
  const utc = new Date(Date.UTC(year, month - 1, day + days));
  return isoDate(utc.getUTCFullYear(), utc.getUTCMonth() + 1, utc.getUTCDate());
}

/** The nth weekday in a month. Sunday is 0. Thanksgiving is the fourth Thursday of November. */
function nthWeekday(year: number, month: number, weekday: number, n: number): string | undefined {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const delta = (weekday - first.getUTCDay() + 7) % 7;
  return isoDate(year, month, 1 + delta + (n - 1) * 7);
}

/** Black Friday is the day after Thanksgiving. Cyber Monday is the following Monday. */
function parseShoppingDay(text: string): string | undefined {
  const year = Number(text.match(/\b(20\d{2})\b/)?.[1]);
  if (!year) return undefined;
  const thanksgiving = nthWeekday(year, 11, 4, 4);
  if (!thanksgiving) return undefined;
  if (/\bblack friday\b/i.test(text)) return shiftISO(thanksgiving, 1);
  if (/\bcyber monday\b/i.test(text)) return shiftISO(thanksgiving, 4);
  return undefined;
}

function parseRelativeSpan(text: string, now: Date): { start: string; end: string } | undefined {
  const today = etISO(now);
  if (!today) return undefined;
  if (/\byesterday\b/i.test(text)) {
    const day = shiftISO(today, -1);
    return day ? { start: day, end: day } : undefined;
  }
  if (/\blast week\b/i.test(text)) {
    const start = shiftISO(today, -7);
    const end = shiftISO(today, -1);
    if (!start || !end) return undefined;
    return { start, end };
  }
  return undefined;
}

function isPurchaseStatement(query: string): boolean {
  return /\b(?:bought|buy|buying|ordered|ordering|purchased)\b/i.test(query);
}

function wantsStoredReturn(query: string, now: Date): boolean {
  const text = query.toLowerCase();
  if (/\breturns?\b/.test(text) || /\b(?:deadline|last day|how long)\b/.test(text)) return true;
  if (/\bgift\b/.test(text) && /\b(?:christmas|holiday)\b/.test(text)) return true;
  return isPurchaseStatement(query) && Boolean(parsePurchaseMonth(query) || parseShoppingDay(query) || parseRelativeSpan(query, now));
}

function holidayDeadline(query: string): boolean {
  const text = query.toLowerCase();
  if (/\bpolicy\b/.test(text) || !/\bholiday\b/.test(text) || !/\b(?:deadline|last day)\b/.test(text)) return false;
  const year = text.match(/\b(20\d{2})\b/)?.[1];
  return !year || year === '2026';
}

function giftReturn(query: string): boolean {
  const text = query.toLowerCase();
  return /\bgift\b/.test(text) && /\b(?:christmas|holiday|returns?)\b/.test(text);
}

function lastDayLookup(retailer: string, query: string): PurchaseLookup | undefined {
  const pack = retailerFacts(retailer);
  if (!pack) return undefined;
  const itemQuery = retailer === 'Target' && namedReturn(retailer, query) === 'general' ? '' : query;
  const answer = purchaseAnswer(retailer, pack.facts, itemQuery);
  if (!answer || /2025 holiday season/i.test(answer)) return undefined;
  return { retailer, date: '2026', inside: true, answer, quote: pack.quote, url: pack.url };
}

function lookupSpan(retailer: string, start: string, end: string, query: string): PurchaseLookup | undefined {
  const window = PURCHASE_WINDOWS.find((row) => row.retailer === retailer);
  const pack = retailerFacts(retailer);
  if (!window || !pack) return undefined;
  if (start >= window.start && end <= window.end) return lookupPurchase(retailer, end, query);
  if (retailer === 'Target') return lastDayLookup(retailer, '');
  const bounds = factDetail(pack.facts, PURCHASE_FACT[retailer] ?? '');
  if (!bounds) return undefined;
  return { retailer, date: start, inside: true, answer: bounds, quote: pack.quote, url: pack.url };
}

function priceChangeAsk(query: string): boolean {
  return /price[\s-]+(?:match|adjustment|adjust|drops?)|\bprice drop\b|lowers? the price|refund the difference|difference back/i.test(query);
}

export function purchaseFromQuery(query: string, now = new Date()): PurchaseLookup | undefined {
  if (priceChangeAsk(query)) return undefined;
  const retailer = oneRetailer(query);
  if (!retailer || !wantsStoredReturn(query, now)) return undefined;
  const date = parsePurchaseDate(query) ?? parseShoppingDay(query);
  if (date) return lookupPurchase(retailer, date, query);
  const month = parsePurchaseMonth(query);
  if (month) return lookupPurchaseMonth(retailer, month.year, month.month, query);
  const span = parseRelativeSpan(query, now);
  if (span) return lookupSpan(retailer, span.start, span.end, query);
  if (giftReturn(query) || holidayDeadline(query)) return lastDayLookup(retailer, query);
  return undefined;
}

/** A 2026 holiday return policy question uses the stored window, not a prior-year page. */
export function holidayPolicyFromQuery(query: string): PurchaseLookup | undefined {
  if (priceChangeAsk(query)) return undefined;
  const text = query.toLowerCase();
  if (!/\b2026\b/.test(text) || !/\bholiday\b/.test(text) || !/\breturns?\b/.test(text)) return undefined;
  if (parsePurchaseDate(query) || parsePurchaseMonth(query)) return undefined;
  const named = RETAILERS.filter((retailer) => retailer.pattern.test(text));
  if (named.length !== 1) return undefined;
  const retailer = named[0]?.name;
  const pack = retailer ? retailerFacts(retailer) : undefined;
  if (!retailer || !pack) return undefined;
  const answer = policyAnswer(retailer, pack.facts);
  if (!answer || /2025 holiday season/i.test(answer)) return undefined;
  return { retailer, date: '2026', inside: true, answer, quote: pack.quote, url: pack.url };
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
  fee: 'Return fee',
};

export function returnPartLabel(part: ReturnPart): string {
  return PART_LABEL[part];
}

/** The same retailer windows, last days, exceptions, quotes, and URLs as the returns page. */
export function returnWindowsMarkdown(): string {
  const names: string[] = [];
  for (const fact of RETURN_FACTS) {
    if (!names.includes(fact.retailer)) names.push(fact.retailer);
  }
  const parts: ReturnPart[] = ['purchase', 'begins', 'last', 'exception', 'fee'];
  const articles = names.map((retailer) => {
    const sections = parts.flatMap((part) => {
      const facts = RETURN_FACTS.filter((fact) => fact.retailer === retailer && fact.part === part);
      if (!facts.length) return [];
      return [`### ${returnPartLabel(part)}`, '', ...facts.map((fact) => (fact.part === 'fee' ? `${fact.detail} Checked ${RETURN_FEE_CHECKED}.` : fact.detail)), ''];
    });
    const quotes = distinctQuoteSentences(RETURN_FACTS.filter((fact) => fact.retailer === retailer).map((fact) => fact.quote).join('\n'));
    const url = RETURN_FACTS.find((fact) => fact.retailer === retailer)?.url ?? '';
    return [`## ${retailer}`, '', ...sections, ...quotes.map((quote) => `> ${quote}`), '', url].join('\n');
  });
  const loftie = [
    '## Loftie',
    '',
    `> ${LOFTIE_RETURN.quote}`,
    '',
    LOFTIE_RETURN.detail,
    '',
    `Checked ${LOFTIE_RETURN_CHECKED}.`,
    '',
    LOFTIE_RETURN.url,
  ].join('\n');
  const costco = [
    '## Costco',
    '',
    `> ${COSTCO_RETURN_GENERAL}`,
    '',
    `> ${COSTCO_RETURN_ELECTRONICS}`,
    '',
    `Checked ${COSTCO_RETURN_CHECKED}.`,
    '',
    COSTCO_RETURN_URL,
  ].join('\n');
  return [
    '# Holiday return windows',
    '',
    'The purchase window, the last return day, and the product exceptions each retailer page states.',
    '',
    articles.join('\n\n'),
    '',
    loftie,
    '',
    costco,
    '',
    '[Retail sales](/deals)',
    '',
    '[Calendar](/returns.ics)',
    '',
  ].join('\n');
}

/** Last return days already stated on /returns. A relative period, such as 15 days, is not a date. */
const LAST_RETURN_DAYS: readonly { id: string; when: string }[] = [
  { id: 'walmart-last', when: 'January 31, 2027' },
  { id: 'amazon-last', when: 'January 31, 2027' },
  { id: 'amazon-apple', when: 'January 15, 2027' },
  { id: 'target-electronics', when: 'January 24, 2027' },
  { id: 'target-apple', when: 'January 8, 2027' },
  { id: 'target-plus', when: 'January 24, 2027' },
  { id: 'macys-last', when: 'January 31, 2027' },
  { id: 'bestbuy-last', when: 'Jan. 15, 2027' },
  { id: 'bestbuy-member', when: 'Jan. 31, 2027' },
];

const ICS_MONTH: Record<string, string> = {
  jan: '01', january: '01', feb: '02', february: '02', mar: '03', march: '03',
  apr: '04', april: '04', may: '05', jun: '06', june: '06', jul: '07', july: '07',
  aug: '08', august: '08', sep: '09', sept: '09', september: '09', oct: '10', october: '10',
  nov: '11', november: '11', dec: '12', december: '12',
};

function icsDate(phrase: string): string | undefined {
  const match = phrase.match(/^(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?\s+(\d{1,2}),?\s+(20\d{2})$/i);
  if (!match) return undefined;
  const month = ICS_MONTH[match[1]!.toLowerCase().replace(/\./g, '')];
  if (!month) return undefined;
  return `${match[3]}${month}${match[2]!.padStart(2, '0')}`;
}

function icsEscape(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

export interface ReturnCalendarEvent {
  id: string;
  date: string;
  when: string;
  summary: string;
  url: string;
}

/** One event per stored last return day. The date is the phrase already in that fact. */
export function returnCalendarEvents(): ReturnCalendarEvent[] {
  const events: ReturnCalendarEvent[] = [];
  for (const day of LAST_RETURN_DAYS) {
    const fact = RETURN_FACTS.find((item) => item.id === day.id);
    const date = fact && fact.detail.includes(day.when) ? icsDate(day.when) : undefined;
    if (!fact || !date) continue;
    events.push({ id: fact.id, date, when: day.when, summary: fact.detail, url: fact.url });
  }
  return events;
}

/** text/calendar body. Each DTSTART is a last return day /returns already states. */
export function returnCalendarIcs(): string {
  const events = returnCalendarEvents().map((event) => [
    'BEGIN:VEVENT',
    `UID:${event.id}@zo.fyi`,
    'DTSTAMP:20261211T120000Z',
    `DTSTART;VALUE=DATE:${event.date}`,
    'DURATION:P1D',
    `SUMMARY:${icsEscape(event.summary)}`,
    `URL:${event.url}`,
    'END:VEVENT',
  ].join('\r\n'));
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//zo.fyi//returns//EN', 'CALSCALE:GREGORIAN', ...events, 'END:VCALENDAR', ''].join('\r\n');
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
