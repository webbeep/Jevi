/**
 * Dollar changes whose Federal Register abstract says from one figure to another.
 * Read from the document text on 2026-12-09. A 2027 question uses the new figure.
 * A 2026, current, or today question uses the old figure and names the change date.
 */

import { checkedLabel } from './pricePage';

export const FRESH_CHECKED = '2026-12-09';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const;

interface FreshRow {
  id: string;
  name: string;
  unit: string;
  oldCents: number;
  newCents: number;
  effectiveOn: string;
  publishedOn: string;
  url: string;
  ageDays: number;
}

/** Figures re-read in the full text. Cents. A threshold of $73,400 is 7340000. */
const ROWS: readonly FreshRow[] = [
  {
    id: 'reg-z',
    name: 'Regulation Z exemption threshold',
    unit: '',
    oldCents: 7_340_000,
    newCents: 7_630_000,
    effectiveOn: '2027-01-01',
    publishedOn: '2026-11-30',
    url: 'https://www.federalregister.gov/documents/2026/11/30/2026-24346/truth-in-lending-regulation-z',
    ageDays: 9,
  },
  {
    id: 'reg-m',
    name: 'Regulation M exemption threshold',
    unit: '',
    oldCents: 7_340_000,
    newCents: 7_630_000,
    effectiveOn: '2027-01-01',
    publishedOn: '2026-11-30',
    url: 'https://www.federalregister.gov/documents/2026/11/30/2026-24345/consumer-leasing-regulation-m',
    ageDays: 9,
  },
  {
    id: 'hpml',
    name: 'Higher-priced mortgage appraisal exemption',
    unit: '',
    oldCents: 3_420_000,
    newCents: 3_550_000,
    effectiveOn: '2027-01-01',
    publishedOn: '2026-11-30',
    url: 'https://www.federalregister.gov/documents/2026/11/30/2026-24344/appraisals-for-higher-priced-mortgage-loans-exemption-threshold',
    ageDays: 9,
  },
  {
    id: 'citrus',
    name: 'Texas orange and grapefruit assessment',
    unit: 'per 7/10-bushel carton',
    oldCents: 4,
    newCents: 7,
    effectiveOn: '2027-01-07',
    publishedOn: '2026-12-08',
    url: 'https://www.federalregister.gov/documents/2026/12/08/2026-24827/oranges-and-grapefruit-grown-in-lower-rio-grande-valley-in-texas-increased-assessment-rate',
    ageDays: 1,
  },
  {
    id: 'dates',
    name: 'California date assessment',
    unit: 'per hundredweight',
    oldCents: 5,
    newCents: 25,
    effectiveOn: '2027-01-04',
    publishedOn: '2026-12-04',
    url: 'https://www.federalregister.gov/documents/2026/12/04/2026-24607/domestic-dates-produced-or-packed-in-riverside-county-california-increased-assessment-rate',
    ageDays: 5,
  },
  {
    id: 'onions',
    name: 'Idaho-Eastern Oregon onion assessment',
    unit: 'per hundredweight',
    oldCents: 7,
    newCents: 5,
    effectiveOn: '2027-01-04',
    publishedOn: '2026-12-04',
    url: 'https://www.federalregister.gov/documents/2026/12/04/2026-24608/onions-grown-in-certain-designated-counties-in-idaho-and-malheur-county-oregon-decreased-assessment',
    ageDays: 5,
  },
];

/** Re-read. The abstract and the body state no from-dollar to-dollar price. */
export const INTERNATIONAL_NOTE = 'International competitive services: Document 2026-24269, published November 30, 2026, is effective January 17, 2027. The text does not state a from-dollar to-dollar price. There is no stored price. From https://www.federalregister.gov/documents/2026/11/30/2026-24269/international-competitive-services-product-and-price-changes.';

export type FreshKind = '2026' | '2027';

export interface FreshQuote {
  id: string;
  name: string;
  kind: FreshKind;
  heroCents: number;
  hero: string;
  plan: string;
  sentence: string;
  url: string;
  ageDays: number;
}

function money(cents: number): string {
  const abs = Math.abs(cents);
  const sign = cents < 0 ? '-' : '';
  if (abs >= 100_000 && abs % 100 === 0) {
    const dollars = String(abs / 100).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return `${sign}$${dollars}`;
  }
  return `${sign}$${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

function longDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  const name = MONTHS[(month ?? 0) - 1];
  if (!name || !year || !day) return iso;
  return `${name} ${day}, ${year}`;
}

function withUnit(cents: number, unit: string): string {
  const figure = money(cents);
  return unit ? `${figure} ${unit}` : figure;
}

function rowLine(row: FreshRow): string {
  return `${row.name}: The 2026 figure is ${withUnit(row.oldCents, row.unit)}. The 2027 figure is ${withUnit(row.newCents, row.unit)}, effective ${longDate(row.effectiveOn)}. Published ${longDate(row.publishedOn)}. From ${row.url}. Checked ${checkedLabel(FRESH_CHECKED)}.`;
}

export function freshPageLines(): string[] {
  return [...ROWS.map(rowLine), INTERNATIONAL_NOTE];
}

export function freshAsk(query: string): boolean {
  return productAsked(query) !== undefined;
}

function productAsked(query: string): FreshRow | undefined {
  const q = query.toLowerCase();
  if (/regulation z|reg z|truth in lending/.test(q)) return ROWS.find((row) => row.id === 'reg-z');
  if (/regulation m|reg m|consumer leasing/.test(q)) return ROWS.find((row) => row.id === 'reg-m');
  if (/higher-priced mortgage|hpml|appraisal exemption/.test(q)) return ROWS.find((row) => row.id === 'hpml');
  if (/grapefruit|texas orange|texas citrus|rio grande/.test(q)) return ROWS.find((row) => row.id === 'citrus');
  if (/domestic date|california date|riverside date|date assessment/.test(q)) return ROWS.find((row) => row.id === 'dates');
  if (/\bonions?\b/.test(q)) return ROWS.find((row) => row.id === 'onions');
  return undefined;
}

function wantsNew(query: string): boolean {
  const has2027 = /\b2027\b/.test(query) || /\bstarting january\b/i.test(query);
  const hasOld = /\b2026\b/.test(query) || /\b(?:current|today|today's)\b/i.test(query);
  if (has2027 && !hasOld) return true;
  if (hasOld && !has2027) return false;
  if (has2027 && hasOld) {
    const asked2027 = query.search(/\b2027\b/);
    const asked2026 = query.search(/\b2026\b/);
    if (asked2026 === -1) return true;
    return asked2027 !== -1 && asked2027 < asked2026;
  }
  return false;
}

export function freshMissing(): string {
  return 'That change is not in the checked list. There is no price.';
}

export function freshQuote(query: string): FreshQuote | undefined {
  const row = productAsked(query);
  if (!row) return undefined;
  const next = wantsNew(query);
  const heroCents = next ? row.newCents : row.oldCents;
  const kind: FreshKind = next ? '2027' : '2026';
  const sentence = next
    ? `The 2027 ${row.name} is ${withUnit(row.newCents, row.unit)}, effective ${longDate(row.effectiveOn)}. The 2026 figure is ${withUnit(row.oldCents, row.unit)}. Published ${longDate(row.publishedOn)}. From ${row.url}. Checked ${checkedLabel(FRESH_CHECKED)}.`
    : `The current ${row.name} is ${withUnit(row.oldCents, row.unit)}. It changes to ${withUnit(row.newCents, row.unit)} on ${longDate(row.effectiveOn)}. Published ${longDate(row.publishedOn)}. From ${row.url}. Checked ${checkedLabel(FRESH_CHECKED)}.`;
  return {
    id: row.id,
    name: row.name,
    kind,
    heroCents,
    hero: money(heroCents),
    plan: next ? '2027 figure' : '2026 figure',
    sentence,
    url: row.url,
    ageDays: row.ageDays,
  };
}
