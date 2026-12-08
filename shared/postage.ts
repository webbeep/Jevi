/**
 * Retail USPS prices from two Notice 123 lists.
 * The holiday list is live Notice 123, effective October 4, 2026.
 * The regular list is the July 12, 2026 archive.
 * A commercial price is not stored. A difference or an N-piece total is computed.
 */

import { checkedLabel } from './pricePage';

export const POSTAGE_CHECKED = '2026-12-08';
export const HOLIDAY_PAGE = 'https://pe.usps.com/text/dmm300/Notice123.htm';
export const REGULAR_PAGE = 'https://pe.usps.com/Archive/NHTML/DMMArchive20260712/Notice123.htm';
export const HOLIDAY_NEWS = 'https://about.usps.com/newsroom/national-releases/2026/0825-usps-announces-temporary-price-change-for-2026-holiday-shipping-season.htm';

const HOLIDAY_WINDOW = 'Oct 4, 2026 – Jan 17, 2027';
const REGULAR_LIST = 'July 12, 2026 list';

export type PostageId =
  | 'pm-fre'
  | 'pm-legal-fre'
  | 'pm-padded-fre'
  | 'pm-small-frb'
  | 'pm-medium-frb'
  | 'pm-large-frb'
  | 'pm-apo-frb'
  | 'pme-fre'
  | 'ga-4oz-z1'
  | 'pm-1lb-z1'
  | 'letter-stamped'
  | 'letter-metered'
  | 'postcard'
  | 'nonmachinable';

interface PostageRow {
  id: PostageId;
  name: string;
  /** Retail cents on the October 4, 2026 list. */
  holiday: number;
  /** Retail cents on the July 12, 2026 list. */
  regular: number;
}

/** Retail cents read from the two Notice 123 pages on 2026-12-08. */
const ROWS: readonly PostageRow[] = [
  { id: 'pm-fre', name: 'Priority Mail Flat Rate Envelope', holiday: 1390, regular: 1290 },
  { id: 'pm-legal-fre', name: 'Priority Mail Legal Flat Rate Envelope', holiday: 1425, regular: 1325 },
  { id: 'pm-padded-fre', name: 'Priority Mail Padded Flat Rate Envelope', holiday: 1500, regular: 1400 },
  { id: 'pm-small-frb', name: 'Priority Mail Small Flat Rate Box', holiday: 1465, regular: 1365 },
  { id: 'pm-medium-frb', name: 'Priority Mail Medium Flat Rate Box', holiday: 2580, regular: 2480 },
  { id: 'pm-large-frb', name: 'Priority Mail Large Flat Rate Box', holiday: 3610, regular: 3400 },
  { id: 'pm-apo-frb', name: 'Priority Mail APO/FPO/DPO Flat Rate Box', holiday: 3465, regular: 3255 },
  { id: 'pme-fre', name: 'Priority Mail Express Flat Rate Envelope', holiday: 3825, regular: 3590 },
  { id: 'ga-4oz-z1', name: 'USPS Ground Advantage retail, 4 oz, Zone 1', holiday: 840, regular: 790 },
  { id: 'pm-1lb-z1', name: 'Priority Mail retail, 1 lb, Zone 1', holiday: 1150, regular: 1100 },
  { id: 'letter-stamped', name: '1 oz stamped letter', holiday: 82, regular: 82 },
  { id: 'letter-metered', name: '1 oz metered letter', holiday: 78, regular: 78 },
  { id: 'postcard', name: 'postcard', holiday: 65, regular: 65 },
  { id: 'nonmachinable', name: 'nonmachinable surcharge', holiday: 49, regular: 49 },
];

const BY_ID = new Map(ROWS.map((row) => [row.id, row]));

export type PostageKind = 'holiday' | 'regular' | 'diff' | 'total' | 'change' | 'letters';

export interface PostageQuote {
  id: PostageId | 'letters';
  kind: PostageKind;
  heroCents: number;
  /** Two decimals, including a whole-dollar retail price such as $15.00. */
  hero: string;
  plan: string;
  sentence: string;
  url: string;
}

function money(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  return `${sign}$${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

function checked(): string {
  return checkedLabel(POSTAGE_CHECKED);
}

function rowSentence(row: PostageRow, which: 'holiday' | 'regular'): string {
  const holiday = `The holiday price (${HOLIDAY_WINDOW}) is ${money(row.holiday)}.`;
  const regular = `The regular price (${REGULAR_LIST}) is ${money(row.regular)}.`;
  const lead = which === 'holiday'
    ? `The current price of a ${row.name} is ${money(row.holiday)}, the holiday price (${HOLIDAY_WINDOW}).`
    : `The regular price of a ${row.name} is ${money(row.regular)}, the ${REGULAR_LIST}.`;
  return `${lead} ${which === 'holiday' ? regular : holiday} From ${which === 'holiday' ? HOLIDAY_PAGE : REGULAR_PAGE} and ${which === 'holiday' ? REGULAR_PAGE : HOLIDAY_PAGE}, checked ${checked()}.`;
}

function sources(which: 'holiday' | 'regular' | 'both'): string {
  const lists = which === 'regular'
    ? `${REGULAR_PAGE} and ${HOLIDAY_PAGE}`
    : `${HOLIDAY_PAGE} and ${REGULAR_PAGE}`;
  return `From ${lists}. The holiday window ends at 12 a.m. CT on Jan 17, 2027, from ${HOLIDAY_NEWS}. Checked ${checked()}.`;
}

export function postagePageLines(): string[] {
  return ROWS.map((row) => {
    const same = row.holiday === row.regular ? ' The two lists state the same retail price.' : '';
    return `${row.name}: the holiday price (${HOLIDAY_WINDOW}) is ${money(row.holiday)}. The regular price (${REGULAR_LIST}) is ${money(row.regular)}.${same} ${sources('both')}`;
  });
}

/** A USPS retail postage question, including one this list does not store. */
export function postageAsk(query: string): boolean {
  return /\b(?:usps|postage|stamps?|stamped|metered|postcard|flat rate|priority mail|ground advantage|nonmachinable|first-class|forever stamp|additional ounce|extra ounce)\b/i.test(query);
}

function wantsRegular(query: string): boolean {
  return /\bregular\b/i.test(query)
    || /\bjuly\s*12\b/i.test(query)
    || /\bnon-holiday\b/i.test(query)
    || /\bafter\s+january\s+17\b/i.test(query)
    || /\bon\s+january\s+17\b/i.test(query);
}

function wantsChange(query: string): boolean {
  return /\b(?:change|changed|unchanged)\b/i.test(query) && !/\bhow much more\b/i.test(query);
}

function wantsDiff(query: string): boolean {
  return /\b(?:difference|minus)\b/i.test(query)
    || /\bhow much more\b/i.test(query)
    || (/\bmore\b/i.test(query) && /\bthan\b/i.test(query));
}

function piecesAsked(query: string): number | undefined {
  const match = query.match(/\b(\d{1,3})(?!\s*(?:oz|ounce|ounces|lb|lbs|pound|pounds|zone)\b)(?:\s+[a-z0-9/-]+){0,8}?\s+(?:stamps|stamped letters|metered letters|postcards|flat rate envelopes|envelopes|boxes|pieces|surcharges)\b/i);
  if (!match) return undefined;
  const count = Number(match[1]);
  return count >= 2 && count <= 100 ? count : undefined;
}

function otherWeight(query: string, id: PostageId): boolean {
  const ounces = query.match(/\b(\d+)\s*(?:oz|ounce|ounces)\b/i);
  const pounds = query.match(/\b(\d+)\s*(?:lb|lbs|pound|pounds)\b/i);
  if (id === 'ga-4oz-z1') {
    if (pounds) return true;
    if (ounces && Number(ounces[1]) !== 4) return true;
  }
  if (id === 'pm-1lb-z1') {
    if (ounces) return true;
    if (pounds && Number(pounds[1]) !== 1) return true;
  }
  return false;
}

function otherZone(query: string, id: PostageId): boolean {
  if (id !== 'ga-4oz-z1' && id !== 'pm-1lb-z1') return false;
  const zone = query.match(/\bzone\s*(\d+)\b/i);
  return zone !== null && Number(zone[1]) !== 1;
}

type Pick = PostageId | 'letters' | 'commercial' | 'unlisted';

function productAsked(query: string): Pick {
  const q = query.toLowerCase();
  if (/\bcommercial\b/.test(q) && !/\bretail\b/.test(q)) return 'commercial';
  if (/nonmachinable/.test(q)) return 'nonmachinable';
  if (/postcard/.test(q)) return 'postcard';
  const letters = /\bletter\b/.test(q) || /\bstamp/.test(q);
  const stamped = /\bstamped\b|\bstamp\b|\bstamps\b|forever/.test(q) || (letters && !/metered/.test(q) && !/flat rate/.test(q));
  const metered = /metered/.test(q);
  if (stamped && metered) return 'letters';
  if (metered) return 'letter-metered';
  if (stamped && !/flat rate/.test(q)) return 'letter-stamped';
  if (/apo|fpo|dpo/.test(q)) return 'pm-apo-frb';
  if (/express/.test(q) && /flat rate/.test(q)) {
    if (/legal|padded/.test(q)) return 'unlisted';
    return 'pme-fre';
  }
  if (/ground advantage/.test(q)) {
    if (otherWeight(query, 'ga-4oz-z1') || otherZone(query, 'ga-4oz-z1')) return 'unlisted';
    return 'ga-4oz-z1';
  }
  if (/legal/.test(q) && /flat rate/.test(q)) return 'pm-legal-fre';
  if (/padded/.test(q) && /flat rate/.test(q)) return 'pm-padded-fre';
  if (/small/.test(q) && /flat rate/.test(q)) return 'pm-small-frb';
  if (/medium/.test(q) && /flat rate/.test(q)) return 'pm-medium-frb';
  if (/large/.test(q) && /flat rate/.test(q)) return 'pm-large-frb';
  if (/flat rate/.test(q) && /envelope/.test(q)) return 'pm-fre';
  if (/priority mail/.test(q) && !/flat rate/.test(q)) {
    if (otherWeight(query, 'pm-1lb-z1') || otherZone(query, 'pm-1lb-z1')) return 'unlisted';
    if (/\b1\s*(?:lb|pound)\b|\bone pound\b|\bzone\s*1\b/i.test(query)) return 'pm-1lb-z1';
    return 'unlisted';
  }
  if (/flat rate/.test(q)) return 'unlisted';
  return 'unlisted';
}

export function postageMissing(query: string): string {
  const picked = productAsked(query);
  if (picked === 'commercial') return 'The checked list is retail. There is no commercial price.';
  return 'That postage product is not in the checked retail list. There is no price.';
}

export function postageQuote(query: string): PostageQuote | undefined {
  const picked = productAsked(query);
  if (picked === 'commercial' || picked === 'unlisted') return undefined;
  if (picked === 'letters') {
    const stamped = BY_ID.get('letter-stamped')!;
    const metered = BY_ID.get('letter-metered')!;
    const which = wantsRegular(query) ? 'regular' : 'holiday';
    const stampedCents = which === 'holiday' ? stamped.holiday : stamped.regular;
    const meteredCents = which === 'holiday' ? metered.holiday : metered.regular;
    const list = which === 'holiday' ? `holiday price (${HOLIDAY_WINDOW})` : `regular price (${REGULAR_LIST})`;
    return {
      id: 'letters',
      kind: 'letters',
      heroCents: stampedCents,
      hero: money(stampedCents),
      plan: 'stamped and metered',
      sentence: `The 1 oz stamped letter is ${money(stampedCents)}. The 1 oz metered letter is ${money(meteredCents)}. They are stated separately. Both figures are the ${list}. ${sources(which)}`,
      url: which === 'holiday' ? HOLIDAY_PAGE : REGULAR_PAGE,
    };
  }
  const row = BY_ID.get(picked);
  if (!row) return undefined;
  const which = wantsRegular(query) ? 'regular' : 'holiday';
  const unit = which === 'holiday' ? row.holiday : row.regular;
  const count = piecesAsked(query);
  if (wantsChange(query)) {
    const changed = row.holiday !== row.regular;
    return {
      id: row.id,
      kind: 'change',
      heroCents: row.holiday,
      hero: money(row.holiday),
      plan: changed ? 'changed' : 'unchanged',
      sentence: changed
        ? `Yes. The ${row.name} holiday price (${HOLIDAY_WINDOW}) is ${money(row.holiday)}. The regular price (${REGULAR_LIST}) is ${money(row.regular)}. ${sources('both')}`
        : `No. The ${row.name} is ${money(row.holiday)} on the holiday list (${HOLIDAY_WINDOW}) and ${money(row.regular)} on the ${REGULAR_LIST}. ${sources('both')}`,
      url: HOLIDAY_PAGE,
    };
  }
  if (count !== undefined && wantsDiff(query)) {
    const gap = (row.holiday - row.regular) * count;
    return {
      id: row.id,
      kind: 'total',
      heroCents: gap,
      hero: money(gap),
      plan: `${count} pieces`,
      sentence: `Computed: ${count} × ${money(row.holiday - row.regular)} = ${money(gap)}. That is the holiday price minus the regular price for a ${row.name}, ${count} ${count === 1 ? 'time' : 'times'}. ${sources('both')}`,
      url: HOLIDAY_PAGE,
    };
  }
  if (count !== undefined) {
    const total = unit * count;
    return {
      id: row.id,
      kind: 'total',
      heroCents: total,
      hero: money(total),
      plan: `${count} pieces`,
      sentence: `Computed: ${count} × ${money(unit)} = ${money(total)}. Each ${row.name} is ${money(unit)}, the ${which === 'holiday' ? `holiday price (${HOLIDAY_WINDOW})` : `regular price (${REGULAR_LIST})`}. ${sources(which)}`,
      url: which === 'holiday' ? HOLIDAY_PAGE : REGULAR_PAGE,
    };
  }
  if (wantsDiff(query)) {
    const gap = row.holiday - row.regular;
    return {
      id: row.id,
      kind: 'diff',
      heroCents: gap,
      hero: money(gap),
      plan: 'holiday minus regular',
      sentence: `Computed: ${money(row.holiday)} − ${money(row.regular)} = ${money(gap)}. The holiday price (${HOLIDAY_WINDOW}) of a ${row.name} minus the regular price (${REGULAR_LIST}). ${sources('both')}`,
      url: HOLIDAY_PAGE,
    };
  }
  return {
    id: row.id,
    kind: which,
    heroCents: unit,
    hero: money(unit),
    plan: which === 'holiday' ? 'holiday price' : 'regular price',
    sentence: rowSentence(row, which),
    url: which === 'holiday' ? HOLIDAY_PAGE : REGULAR_PAGE,
  };
}
