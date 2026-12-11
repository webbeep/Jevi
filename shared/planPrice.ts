/**
 * Plan prices re-read on December 9, 2026 from the vendor's own page.
 * A blog is not a source. A figure that was not on the page is not stored.
 * The window is a price change on or after August 12, 2026.
 */

import { checkedLabel } from './pricePage';

export const PLAN_CHECKED = '2026-12-09';

const PEACOCK = 'https://www.peacocktv.com/help/article/price-increase';
const DISCOVERY = 'https://help.discoveryplus.com/hc/en-us/articles/44215500551191-discovery-plan-price-changes';
const MONZO = 'https://monzo.com/help/monzo-plus/plus-premium-plan-price-changes';
const BEIN = 'https://support.connect-au.beinsports.com/hc/en-us/articles/37954547171853-Notice-Australia-Price-Adjustment';
const LOTRO = 'https://www.lotro.com/news/lotro-vip-pricing-adjustment-en';

interface PlanTest {
  test: RegExp;
  hero: string;
}

interface PlanRow {
  id: string;
  name: string;
  plan: string;
  url: string;
  /** Phrases copied from the official page. */
  needles: readonly string[];
  sentence: string;
  tests: readonly PlanTest[];
}

export interface PlanQuote {
  id: string;
  name: string;
  hero: string;
  plan: string;
  sentence: string;
  url: string;
  /** Phrases copied from the official page. */
  snapshot: string;
}

function sentence(name: string, body: string, url: string): string {
  return `${name}: ${body} ${url} Checked ${checkedLabel(PLAN_CHECKED)}.`;
}

const ROWS: readonly PlanRow[] = [
  {
    id: 'peacock-select-monthly',
    name: 'Peacock Select monthly',
    plan: 'Select monthly',
    url: PEACOCK,
    needles: ['Select Monthly', '$7.99', '$8.99', 'August 18, 2026'],
    sentence: sentence('Peacock Select monthly', 'the price in force as of August 18, 2026 is $8.99. The original price on that page is $7.99.', PEACOCK),
    tests: [
      { test: /Peacock Select monthly price as of August 18/, hero: '$8.99' },
      { test: /Peacock Select monthly price before August 18/, hero: '$7.99' },
    ],
  },
  {
    id: 'peacock-premium-monthly',
    name: 'Peacock Premium monthly',
    plan: 'Premium monthly',
    url: PEACOCK,
    needles: ['Premium Monthly', '$10.99', '$12.99', 'August 18, 2026'],
    sentence: sentence('Peacock Premium monthly', 'the price in force as of August 18, 2026 is $12.99. The original price on that page is $10.99.', PEACOCK),
    tests: [
      { test: /Peacock Premium monthly price as of August 18/, hero: '$12.99' },
      { test: /Peacock Premium monthly price before that August 18/, hero: '$10.99' },
    ],
  },
  {
    id: 'peacock-plus-monthly',
    name: 'Peacock Premium Plus monthly',
    plan: 'Premium Plus monthly',
    url: PEACOCK,
    needles: ['Premium Plus Monthly', '$16.99', '$19.99', 'August 18, 2026'],
    sentence: sentence('Peacock Premium Plus monthly', 'the price in force as of August 18, 2026 is $19.99. The original price on that page is $16.99.', PEACOCK),
    tests: [
      { test: /Peacock Premium Plus monthly price as of August 18/, hero: '$19.99' },
      { test: /Peacock Premium Plus monthly price listed as the original/, hero: '$16.99' },
    ],
  },
  {
    id: 'peacock-select-annual',
    name: 'Peacock Select annual',
    plan: 'Select annual',
    url: PEACOCK,
    needles: ['Select Annual', '$79.99', '$89.99', 'August 18, 2026'],
    sentence: sentence('Peacock Select annual', 'the price in force as of August 18, 2026 is $89.99. The original price on that page is $79.99.', PEACOCK),
    tests: [
      { test: /Peacock Select annual price as of August 18/, hero: '$89.99' },
      { test: /Peacock Select annual original price/, hero: '$79.99' },
    ],
  },
  {
    id: 'peacock-premium-annual',
    name: 'Peacock Premium annual',
    plan: 'Premium annual',
    url: PEACOCK,
    needles: ['Premium Annual', '$109.99', '$129.99', 'August 18, 2026'],
    sentence: sentence('Peacock Premium annual', 'the price in force as of August 18, 2026 is $129.99. The original price on that page is $109.99.', PEACOCK),
    tests: [
      { test: /Peacock Premium annual price as of August 18/, hero: '$129.99' },
      { test: /Peacock Premium annual original price/, hero: '$109.99' },
    ],
  },
  {
    id: 'peacock-plus-annual',
    name: 'Peacock Premium Plus annual',
    plan: 'Premium Plus annual',
    url: PEACOCK,
    needles: ['Premium Plus Annual', '$169.99', '$199.99', 'August 18, 2026'],
    sentence: sentence('Peacock Premium Plus annual', 'the price in force as of August 18, 2026 is $199.99. The original price on that page is $169.99.', PEACOCK),
    tests: [
      { test: /Peacock Premium Plus annual price as of August 18/, hero: '$199.99' },
      { test: /Peacock Premium Plus annual original price/, hero: '$169.99' },
    ],
  },
  {
    id: 'peacock-apple-premium',
    name: 'Apple TV and Peacock Premium',
    plan: 'Apple TV and Peacock Premium',
    url: PEACOCK,
    needles: ['Apple TV and Peacock Premium', '$14.99', '$17.99', 'September 1, 2026'],
    sentence: sentence('Apple TV and Peacock Premium', 'the price in force as of September 1, 2026 is $17.99. The original price on that page is $14.99.', PEACOCK),
    tests: [
      { test: /Apple TV and Peacock Premium bundle price as of September 1/, hero: '$17.99' },
      { test: /Apple TV and Peacock Premium bundle original price/, hero: '$14.99' },
    ],
  },
  {
    id: 'peacock-apple-plus',
    name: 'Apple TV and Peacock Premium Plus',
    plan: 'Apple TV and Peacock Premium Plus',
    url: PEACOCK,
    needles: ['Apple TV and Peacock Premium Plus', '$19.99', '$22.99', 'September 1, 2026'],
    sentence: sentence('Apple TV and Peacock Premium Plus', 'the price in force as of September 1, 2026 is $22.99. The original price on that page is $19.99.', PEACOCK),
    tests: [
      { test: /Apple TV and Peacock Premium Plus bundle price as of September 1/, hero: '$22.99' },
      { test: /Apple TV and Peacock Premium Plus bundle original price/, hero: '$19.99' },
    ],
  },
  {
    id: 'discovery-ads',
    name: 'discovery+ with ads',
    plan: 'with ads',
    url: DISCOVERY,
    needles: ['increased by $1 to $6.99/month', 'October 13, 2026', 'November 12, 2026'],
    sentence: sentence(
      'discovery+ with ads',
      'the U.S. price in force is $6.99/month, increased by $1. New subscriptions began October 13, 2026. A current subscriber billed by discovery+ or an app store is charged that price on the next billing date on or after November 12, 2026, unless a promotional discount is still in effect.',
      DISCOVERY,
    ),
    tests: [
      { test: /discovery\+ ad-supported plan charge after the October 13/, hero: '$6.99/month' },
      { test: /discovery\+ ad-supported U\.S\. plan rise/, hero: '$1' },
    ],
  },
  {
    id: 'discovery-adfree',
    name: 'discovery+ ad-free',
    plan: 'ad-free',
    url: DISCOVERY,
    needles: ['increased by $2 to $11.99/month', 'October 13, 2026', 'November 12, 2026'],
    sentence: sentence(
      'discovery+ ad-free',
      'the U.S. price in force is $11.99/month, increased by $2. New subscriptions began October 13, 2026. A current subscriber billed by discovery+ or an app store is charged that price on the next billing date on or after November 12, 2026, unless a promotional discount is still in effect.',
      DISCOVERY,
    ),
    tests: [
      { test: /discovery\+ ad-free monthly price after the October 13/, hero: '$11.99/month' },
      { test: /discovery\+ ad-free U\.S\. plan rise/, hero: '$2' },
    ],
  },
  {
    id: 'monzo-plus',
    name: 'Monzo Plus',
    plan: 'Plus',
    url: MONZO,
    needles: ['Monzo Plus: £5', '£6 per month', '14 October 2026'],
    sentence: sentence('Monzo Plus', 'the monthly price on a billing cycle on or after 14 October 2026 is £6 per month. The price before that cycle is £5 per month.', MONZO),
    tests: [
      { test: /Monzo Plus monthly price on a billing date/, hero: '£6' },
      { test: /Monzo Plus monthly price before that billing change/, hero: '£5' },
    ],
  },
  {
    id: 'monzo-premium',
    name: 'Monzo Premium',
    plan: 'Premium',
    url: MONZO,
    needles: ['Monzo Premium: £15', '£17 per month', '14 October 2026'],
    sentence: sentence('Monzo Premium', 'the monthly price on a billing cycle on or after 14 October 2026 is £17 per month. The price before that cycle is £15 per month.', MONZO),
    tests: [
      { test: /Monzo Premium monthly price on a billing date/, hero: '£17' },
      { test: /Monzo Premium monthly price before that billing change/, hero: '£15' },
    ],
  },
  {
    id: 'bein-monthly',
    name: 'beIN SPORTS CONNECT Australia monthly',
    plan: 'monthly',
    url: BEIN,
    needles: ['Monthly plan: Increasing from AUD $15.99 to $16.99', '1st September 2026'],
    sentence: sentence('beIN SPORTS CONNECT Australia monthly', 'the price on the first renewal after 1st September 2026 is AUD $16.99. The price before that renewal is AUD $15.99.', BEIN),
    tests: [
      { test: /beIN SPORTS CONNECT Australia monthly price on a renewal/, hero: 'AUD $16.99' },
      { test: /beIN SPORTS CONNECT Australia monthly price before that adjustment/, hero: 'AUD $15.99' },
    ],
  },
  {
    id: 'bein-annual',
    name: 'beIN SPORTS CONNECT Australia annual',
    plan: 'annual',
    url: BEIN,
    needles: ['Annual plan: Increasing from AUD $159.99 to $169.99', '1st September 2026'],
    sentence: sentence('beIN SPORTS CONNECT Australia annual', 'the price on the first renewal after 1st September 2026 is AUD $169.99. The price before that renewal is AUD $159.99.', BEIN),
    tests: [
      { test: /beIN SPORTS CONNECT Australia annual price on a renewal/, hero: 'AUD $169.99' },
      { test: /beIN SPORTS CONNECT Australia annual price before that adjustment/, hero: 'AUD $159.99' },
    ],
  },
  {
    id: 'lotro-usd-3',
    name: 'LOTRO 3-month VIP, USD',
    plan: '3-month USD',
    url: LOTRO,
    needles: ['$9.99', '$13.99', '$29.97', '$41.97', 'October 14th, 2026', 'October 13th, 2026', 'December 31, 2027'],
    sentence: sentence(
      'LOTRO 3-month VIP, USD',
      'a subscription started on or after October 14th, 2026 is $13.99 a month, $41.97 total. A subscriber from October 13th, 2026 or earlier stays at $9.99 a month, $29.97 total, through at least December 31, 2027.',
      LOTRO,
    ),
    tests: [{ test: /new LOTRO 3-month VIP subscription in USD/, hero: '$13.99' }],
  },
  {
    id: 'lotro-usd-6',
    name: 'LOTRO 6-month VIP, USD',
    plan: '6-month USD',
    url: LOTRO,
    needles: ['$9.99', '$12.99', '$59.94', '$77.94', 'October 14th, 2026'],
    sentence: sentence(
      'LOTRO 6-month VIP, USD',
      'a subscription started on or after October 14th, 2026 is $12.99 a month, $77.94 total. A subscriber from October 13th, 2026 or earlier stays at $9.99 a month, $59.94 total, through at least December 31, 2027.',
      LOTRO,
    ),
    tests: [],
  },
  {
    id: 'lotro-usd-12',
    name: 'LOTRO 12-month VIP, USD',
    plan: '12-month USD',
    url: LOTRO,
    needles: ['$8.33', '$11.99', '$99.99', '$143.88', 'October 14th, 2026', 'December 31, 2027'],
    sentence: sentence(
      'LOTRO 12-month VIP, USD',
      'a subscription started on or after October 14th, 2026 is $11.99 a month, $143.88 total. A subscriber from October 13th, 2026 or earlier stays at $8.33 a month, $99.99 total, through at least December 31, 2027.',
      LOTRO,
    ),
    tests: [{ test: /USD 12-month plan through December 31, 2027/, hero: '$8.33' }],
  },
  {
    id: 'lotro-gbp-3',
    name: 'LOTRO 3-month VIP, GBP',
    plan: '3-month GBP',
    url: LOTRO,
    needles: ['£6.99', '£9.99', '£20.97', '£29.97', 'October 14th, 2026'],
    sentence: sentence(
      'LOTRO 3-month VIP, GBP',
      'a subscription started on or after October 14th, 2026 is £9.99 a month, £29.97 total. A subscriber from October 13th, 2026 or earlier stays at £6.99 a month, £20.97 total, through at least December 31, 2027.',
      LOTRO,
    ),
    tests: [],
  },
  {
    id: 'lotro-gbp-6',
    name: 'LOTRO 6-month VIP, GBP',
    plan: '6-month GBP',
    url: LOTRO,
    needles: ['£6.99', '£9.49', '£41.94', '£56.94', 'October 14th, 2026'],
    sentence: sentence(
      'LOTRO 6-month VIP, GBP',
      'a subscription started on or after October 14th, 2026 is £9.49 a month, £56.94 total. A subscriber from October 13th, 2026 or earlier stays at £6.99 a month, £41.94 total, through at least December 31, 2027.',
      LOTRO,
    ),
    tests: [{ test: /new LOTRO 6-month VIP subscription in GBP/, hero: '£9.49' }],
  },
  {
    id: 'lotro-gbp-12',
    name: 'LOTRO 12-month VIP, GBP',
    plan: '12-month GBP',
    url: LOTRO,
    needles: ['£6.67', '£8.75', '£79.99', '£104.99', 'October 14th, 2026'],
    sentence: sentence(
      'LOTRO 12-month VIP, GBP',
      'a subscription started on or after October 14th, 2026 is £8.75 a month, £104.99 total. A subscriber from October 13th, 2026 or earlier stays at £6.67 a month, £79.99 total, through at least December 31, 2027.',
      LOTRO,
    ),
    tests: [],
  },
  {
    id: 'lotro-eur-3',
    name: 'LOTRO 3-month VIP, EUR',
    plan: '3-month EUR',
    url: LOTRO,
    needles: ['€8.99', '€11.66', '€26.97', '€34.97', 'October 14th, 2026'],
    sentence: sentence(
      'LOTRO 3-month VIP, EUR',
      'a subscription started on or after October 14th, 2026 is €11.66 a month, €34.97 total. A subscriber from October 13th, 2026 or earlier stays at €8.99 a month, €26.97 total, through at least December 31, 2027.',
      LOTRO,
    ),
    tests: [],
  },
  {
    id: 'lotro-eur-6',
    name: 'LOTRO 6-month VIP, EUR',
    plan: '6-month EUR',
    url: LOTRO,
    needles: ['€8.99', '€10.99', '€53.94', '€65.94', 'October 14th, 2026'],
    sentence: sentence(
      'LOTRO 6-month VIP, EUR',
      'a subscription started on or after October 14th, 2026 is €10.99 a month, €65.94 total. A subscriber from October 13th, 2026 or earlier stays at €8.99 a month, €53.94 total, through at least December 31, 2027.',
      LOTRO,
    ),
    tests: [],
  },
  {
    id: 'lotro-eur-12',
    name: 'LOTRO 12-month VIP, EUR',
    plan: '12-month EUR',
    url: LOTRO,
    needles: ['€7.50', '€10.00', '€89.99', '€119.99', 'October 14th, 2026'],
    sentence: sentence(
      'LOTRO 12-month VIP, EUR',
      'a subscription started on or after October 14th, 2026 is €10.00 a month, €119.99 total. A subscriber from October 13th, 2026 or earlier stays at €7.50 a month, €89.99 total, through at least December 31, 2027.',
      LOTRO,
    ),
    tests: [],
  },
  {
    id: 'lotro-cad-3',
    name: 'LOTRO 3-month VIP, CAD',
    plan: '3-month CAD',
    url: LOTRO,
    needles: ['$13.33', '$18.33', '$39.99', '$54.99', 'October 14th, 2026'],
    sentence: sentence(
      'LOTRO 3-month VIP, CAD',
      'a subscription started on or after October 14th, 2026 is $18.33 a month, $54.99 total. A subscriber from October 13th, 2026 or earlier stays at $13.33 a month, $39.99 total, through at least December 31, 2027.',
      LOTRO,
    ),
    tests: [],
  },
  {
    id: 'lotro-aud-3',
    name: 'LOTRO 3-month VIP, AUD',
    plan: '3-month AUD',
    url: LOTRO,
    needles: ['$15.00', '$19.00', '$44.99', '$56.99', 'October 14th, 2026'],
    sentence: sentence(
      'LOTRO 3-month VIP, AUD',
      'a subscription started on or after October 14th, 2026 is $19.00 a month, $56.99 total. A subscriber from October 13th, 2026 or earlier stays at $15.00 a month, $44.99 total, through at least December 31, 2027.',
      LOTRO,
    ),
    tests: [],
  },
];

/** The verified plan-change card, when the question names one stored plan. */
export function planQuote(query: string): PlanQuote | undefined {
  for (const row of ROWS) {
    const hit = row.tests.find((item) => item.test.test(query));
    if (!hit) continue;
    return { id: row.id, name: row.name, hero: hit.hero, plan: row.plan, sentence: row.sentence, url: row.url, snapshot: row.needles.join('\n') };
  }
  return undefined;
}

export function planAsk(query: string): boolean {
  return planQuote(query) !== undefined;
}

/** The same sentences as the answer path. */
export function planPageLines(): string[] {
  return ROWS.map((row) => row.sentence);
}

/** Stored sentences whose official page is on this host. */
export function planLinesForHost(host: string): string[] {
  const name = host.toLowerCase().replace(/^www\./, '');
  if (!name) return [];
  return ROWS.filter((row) => {
    const page = new URL(row.url).hostname.toLowerCase().replace(/^www\./, '');
    return page === name || page.endsWith(`.${name}`) || name.endsWith(`.${page}`);
  }).map((row) => row.sentence);
}

const ASKED_DATE = /(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d|\d{1,2}(?:st|nd|rd|th)?\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)/;

/** One question per plan, the price in force. */
export function planAskedPages(): { slug: string; question: string; answer: string; url: string }[] {
  return ROWS.map((row) => {
    const date = row.needles.find((needle) => ASKED_DATE.test(needle) && /\d{4}/.test(needle));
    const question = date ? `What is the ${row.name} price as of ${date.replace(/\.$/, '')}?` : `What is the ${row.name} price?`;
    return { slug: `price-${row.id}`, question, answer: row.sentence, url: row.url };
  });
}

/** Official page, then the phrases that page has to contain. */
export function planNeedles(): { url: string; needles: readonly string[] }[] {
  const grouped = new Map<string, Set<string>>();
  for (const row of ROWS) {
    const bag = grouped.get(row.url) ?? new Set<string>();
    for (const needle of row.needles) bag.add(needle);
    grouped.set(row.url, bag);
  }
  return [...grouped.entries()].map(([url, bag]) => ({ url, needles: [...bag] }));
}
