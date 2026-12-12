/**
 * Retail and commercial USPS prices from two Notice 123 lists, plus the
 * January 17, 2027 retail bases in Federal Register 2026-24730.
 * Holiday is the live list, effective October 4, 2026, until 12 a.m. CT January 17, 2027.
 * Regular is the July 12, 2026 archive, the pre-holiday list.
 * Starting January 17, 2027 is the Federal Register retail base. It is not the July 12 price.
 * The 11.00% fuel surcharge is stated separately. An all-in is computed, not a posted price.
 * A commercial figure is never called retail. No commercial January 2027 dollar is stored.
 */

import { checkedLabel } from './pricePage';
import { shipByAsk } from './shipBy';

export const POSTAGE_CHECKED = '2026-12-09';
export const HOLIDAY_PAGE = 'https://pe.usps.com/text/dmm300/Notice123.htm';
export const REGULAR_PAGE = 'https://pe.usps.com/Archive/NHTML/DMMArchive20260712/Notice123.htm';
export const HOLIDAY_NEWS = 'https://about.usps.com/newsroom/national-releases/2026/0825-usps-announces-temporary-price-change-for-2026-holiday-shipping-season.htm';
export const JANUARY_PAGE = 'https://www.federalregister.gov/documents/full_text/text/2026/12/07/2026-24730.txt';
export const FUEL_PAGE = 'https://pe.usps.com/FuelSurcharge';
export const PRICE_INDEX = 'https://pe.usps.com/PriceChange/Index';
export const STAMP_NEWS = 'https://about.usps.com/newsroom/national-releases/2026/1112-usps-recommends-shipping-price-adjustments-for-2027.htm';

const HOLIDAY_WINDOW = 'Oct 4, 2026 – Jan 17, 2027';
const REGULAR_LIST = 'July 12, 2026 list';

type Role = 'retail' | 'commercial';
type ListName = 'holiday' | 'regular' | 'january';

interface Quad {
  retailHoliday: number;
  retailRegular: number;
  commercialHoliday: number;
  commercialRegular: number;
}

interface FlatRow {
  id: string;
  name: string;
  retailHoliday: number;
  retailRegular: number;
  commercialHoliday?: number;
  commercialRegular?: number;
  /** Retail base from Federal Register 2026-24730. Absent when that text has no dollar. */
  retailJanuary?: number;
}

/** Cents read from the two Notice 123 pages on 2026-12-08. */
const FLAT: readonly FlatRow[] = [
  { id: 'pm-fre', name: 'Priority Mail Flat Rate Envelope', retailHoliday: 1390, retailRegular: 1290, commercialHoliday: 1197, commercialRegular: 1112, retailJanuary: 1265 },
  { id: 'pm-legal-fre', name: 'Priority Mail Legal Flat Rate Envelope', retailHoliday: 1425, retailRegular: 1325, commercialHoliday: 1251, commercialRegular: 1166, retailJanuary: 1295 },
  { id: 'pm-padded-fre', name: 'Priority Mail Padded Flat Rate Envelope', retailHoliday: 1500, retailRegular: 1400, commercialHoliday: 1284, commercialRegular: 1199, retailJanuary: 1370 },
  { id: 'pm-small-frb', name: 'Priority Mail Small Flat Rate Box', retailHoliday: 1465, retailRegular: 1365, commercialHoliday: 1295, commercialRegular: 1210, retailJanuary: 1340 },
  { id: 'pm-medium-frb', name: 'Priority Mail Medium Flat Rate Box', retailHoliday: 2580, retailRegular: 2480, commercialHoliday: 2202, commercialRegular: 2117, retailJanuary: 2430 },
  { id: 'pm-large-frb', name: 'Priority Mail Large Flat Rate Box', retailHoliday: 3610, retailRegular: 3400, commercialHoliday: 3275, commercialRegular: 3100, retailJanuary: 3335 },
  { id: 'pm-apo-frb', name: 'Priority Mail APO/FPO/DPO Flat Rate Box', retailHoliday: 3465, retailRegular: 3255, commercialHoliday: 3134, commercialRegular: 2959, retailJanuary: 3200 },
  { id: 'pme-fre', name: 'Priority Mail Express Flat Rate Envelope', retailHoliday: 3825, retailRegular: 3590, commercialHoliday: 3346, commercialRegular: 3111 },
  { id: 'letter-stamped', name: '1 oz stamped letter', retailHoliday: 82, retailRegular: 82 },
  { id: 'letter-metered', name: '1 oz metered letter', retailHoliday: 78, retailRegular: 78 },
  { id: 'postcard', name: 'postcard', retailHoliday: 65, retailRegular: 65 },
  { id: 'nonmachinable', name: 'nonmachinable surcharge', retailHoliday: 49, retailRegular: 49 },
];

/** Zone index 0 is Zone 1. Ground Advantage, 4 oz. */
const GA_4OZ: readonly Quad[] = [
  { retailHoliday: 840, retailRegular: 790, commercialHoliday: 733, commercialRegular: 693 },
  { retailHoliday: 855, retailRegular: 805, commercialHoliday: 734, commercialRegular: 694 },
  { retailHoliday: 865, retailRegular: 815, commercialHoliday: 770, commercialRegular: 730 },
  { retailHoliday: 880, retailRegular: 830, commercialHoliday: 786, commercialRegular: 746 },
  { retailHoliday: 935, retailRegular: 860, commercialHoliday: 824, commercialRegular: 769 },
  { retailHoliday: 950, retailRegular: 875, commercialHoliday: 841, commercialRegular: 786 },
  { retailHoliday: 970, retailRegular: 895, commercialHoliday: 862, commercialRegular: 807 },
  { retailHoliday: 1020, retailRegular: 945, commercialHoliday: 895, commercialRegular: 840 },
  { retailHoliday: 1020, retailRegular: 945, commercialHoliday: 895, commercialRegular: 840 },
];

/** Ground Advantage, 1 lb. The row is labeled 1 on the pound table. */
const GA_1LB: readonly Quad[] = [
  { retailHoliday: 1005, retailRegular: 955, commercialHoliday: 801, commercialRegular: 761 },
  { retailHoliday: 1045, retailRegular: 995, commercialHoliday: 808, commercialRegular: 768 },
  { retailHoliday: 1070, retailRegular: 1020, commercialHoliday: 840, commercialRegular: 800 },
  { retailHoliday: 1110, retailRegular: 1060, commercialHoliday: 855, commercialRegular: 815 },
  { retailHoliday: 1170, retailRegular: 1095, commercialHoliday: 929, commercialRegular: 874 },
  { retailHoliday: 1210, retailRegular: 1135, commercialHoliday: 1018, commercialRegular: 963 },
  { retailHoliday: 1270, retailRegular: 1195, commercialHoliday: 1053, commercialRegular: 998 },
  { retailHoliday: 1365, retailRegular: 1290, commercialHoliday: 1122, commercialRegular: 1067 },
  { retailHoliday: 1365, retailRegular: 1290, commercialHoliday: 1122, commercialRegular: 1067 },
];

/** Priority Mail, 1 lb. */
const PM_1LB: readonly Quad[] = [
  { retailHoliday: 1150, retailRegular: 1100, commercialHoliday: 944, commercialRegular: 904 },
  { retailHoliday: 1200, retailRegular: 1150, commercialHoliday: 972, commercialRegular: 932 },
  { retailHoliday: 1215, retailRegular: 1165, commercialHoliday: 1011, commercialRegular: 971 },
  { retailHoliday: 1240, retailRegular: 1190, commercialHoliday: 1080, commercialRegular: 1040 },
  { retailHoliday: 1405, retailRegular: 1305, commercialHoliday: 1382, commercialRegular: 1297 },
  { retailHoliday: 1550, retailRegular: 1450, commercialHoliday: 1532, commercialRegular: 1447 },
  { retailHoliday: 1660, retailRegular: 1560, commercialHoliday: 1593, commercialRegular: 1508 },
  { retailHoliday: 1795, retailRegular: 1695, commercialHoliday: 1607, commercialRegular: 1522 },
  { retailHoliday: 3525, retailRegular: 3425, commercialHoliday: 3333, commercialRegular: 3248 },
];

type ZoneSheet = { service: 'Ground Advantage' | 'Priority Mail'; weight: '4 oz' | '1 lb'; zones: readonly Quad[] };

const ZONE_SHEETS: readonly ZoneSheet[] = [
  { service: 'Ground Advantage', weight: '4 oz', zones: GA_4OZ },
  { service: 'Ground Advantage', weight: '1 lb', zones: GA_1LB },
  { service: 'Priority Mail', weight: '1 lb', zones: PM_1LB },
];

export type PostageKind = 'holiday' | 'regular' | 'january' | 'diff' | 'total' | 'change' | 'letters' | 'role';

export interface PostageQuote {
  id: string;
  kind: PostageKind;
  heroCents: number;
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

function sources(which: ListName | 'both'): string {
  if (which === 'january') {
    return `From ${JANUARY_PAGE}. Fuel surcharge from ${FUEL_PAGE}. The January 2027 price file is still marked Proposed at ${PRICE_INDEX}. Checked ${checked()}.`;
  }
  const lists = which === 'regular'
    ? `${REGULAR_PAGE} and ${HOLIDAY_PAGE}`
    : `${HOLIDAY_PAGE} and ${REGULAR_PAGE}`;
  return `From ${lists}. The holiday window ends at 12 a.m. CT on Jan 17, 2027, from ${HOLIDAY_NEWS}. Checked ${checked()}.`;
}

function quadCents(quad: Quad, role: Role, list: ListName): number | undefined {
  if (list === 'january') return undefined;
  switch (role) {
    case 'retail':
      return list === 'holiday' ? quad.retailHoliday : quad.retailRegular;
    case 'commercial':
      return list === 'holiday' ? quad.commercialHoliday : quad.commercialRegular;
    default: {
      const unreachable: never = role;
      return unreachable;
    }
  }
}

function flatCents(row: FlatRow, role: Role, list: ListName): number | undefined {
  switch (list) {
    case 'holiday':
      return role === 'retail' ? row.retailHoliday : row.commercialHoliday;
    case 'regular':
      return role === 'retail' ? row.retailRegular : row.commercialRegular;
    case 'january':
      return role === 'retail' ? row.retailJanuary : undefined;
    default: {
      const unreachable: never = list;
      return unreachable;
    }
  }
}

function roleWord(role: Role): string {
  switch (role) {
    case 'retail':
      return 'retail';
    case 'commercial':
      return 'commercial';
    default: {
      const unreachable: never = role;
      return unreachable;
    }
  }
}

function listWord(list: ListName): string {
  switch (list) {
    case 'holiday':
      return `holiday price (${HOLIDAY_WINDOW})`;
    case 'regular':
      return `regular price (${REGULAR_LIST})`;
    case 'january':
      return 'January 17, 2027 retail base';
    default: {
      const unreachable: never = list;
      return unreachable;
    }
  }
}

/** Exact base × 1.11. Trailing zeros are dropped. This is not a posted price. */
function computedAllIn(cents: number): string {
  const milli = cents * 111;
  const whole = Math.floor(milli / 10000);
  const frac = String(milli % 10000).padStart(4, '0').replace(/0+$/, '');
  return `$${whole}.${frac}`;
}

function januaryBody(name: string, base: number): string {
  return `The January 17, 2027 retail base of a ${name} is ${money(base)}. The 11.00% fuel surcharge is separate, for January 17, 2027 through January 23, 2027, on retail and commercial package pieces. Computed: ${money(base)} × 1.11 = ${computedAllIn(base)}. That computed amount is not a posted price. USPS has not published the rounding. Postal Explorer still marks the January 2027 price file Proposed, revised November 12, 2026. The Federal Register effective date is January 17, 2027, Governors' Decision No. 26-8. This is not the July 12, 2026 price.`;
}

function fourPrices(quad: Quad): string {
  return `The retail holiday price (${HOLIDAY_WINDOW}) is ${money(quad.retailHoliday)}. The retail regular price (${REGULAR_LIST}) is ${money(quad.retailRegular)}. The commercial holiday price is ${money(quad.commercialHoliday)}. The commercial regular price is ${money(quad.commercialRegular)}.`;
}

function flatPrices(row: FlatRow): string {
  const retail = `The retail holiday price (${HOLIDAY_WINDOW}) is ${money(row.retailHoliday)}. The retail regular price (${REGULAR_LIST}) is ${money(row.retailRegular)}.`;
  if (row.commercialHoliday === undefined || row.commercialRegular === undefined) {
    const same = row.retailHoliday === row.retailRegular ? ' The two lists state the same retail price.' : '';
    return `${retail}${same}`;
  }
  return `${retail} The commercial holiday price is ${money(row.commercialHoliday)}. The commercial regular price is ${money(row.commercialRegular)}.`;
}

function januaryLines(): string[] {
  const products = FLAT.filter((row) => row.retailJanuary !== undefined).map((row) => {
    const base = row.retailJanuary!;
    return `Starting January 17, 2027, ${row.name}: ${januaryBody(row.name, base)} ${sources('january')}`;
  });
  const stamp = `Starting January 17, 2027, 1 oz stamped letter: No. The November 12, 2026 newsroom post says no changes are made to the price of stamps. The retail price stays ${money(82)}. There is no fuel surcharge on a letter. From ${STAMP_NEWS}. Fuel surcharge from ${FUEL_PAGE}. Checked ${checked()}.`;
  return [...products, stamp];
}

export function postagePageLines(): string[] {
  const flats = FLAT.map((row) => `${row.name}: ${flatPrices(row)} ${sources('both')}`);
  const zones = ZONE_SHEETS.flatMap((sheet) => sheet.zones.map((quad, index) => {
    const zone = index + 1;
    return `USPS ${sheet.service}, ${sheet.weight}, Zone ${zone}: ${fourPrices(quad)} ${sources('both')}`;
  }));
  return [...flats, ...zones, ...januaryLines()];
}

export function postageAsk(query: string): boolean {
  if (shipByAsk(query)) return false;
  return /\b(?:usps|postage|stamps?|stamped|metered|postcard|flat rate|priority mail|ground advantage|nonmachinable|first-class|forever stamp|additional ounce|extra ounce|commercial|click-n-ship|click n ship|online label|fuel surcharge|january\s+17)\b/i.test(query);
}

function wantsJanuary(query: string): boolean {
  if (/\b(?:until|before)\s+january\s+17\b/i.test(query)) return false;
  return /\b(?:starting|from|after|on)\s+january\s+17\b/i.test(query)
    || /\bjanuary\s+17,?\s+2027\b/i.test(query);
}

function wantsRegular(query: string): boolean {
  if (wantsJanuary(query)) return false;
  return /\bregular\b/i.test(query)
    || /\bjuly\s*12\b/i.test(query)
    || /\bnon-holiday\b/i.test(query)
    || /\bbefore the holiday\b/i.test(query);
}

function wantsAllIn(query: string): boolean {
  if (/\b(?:does|is|whether)\b/i.test(query) && /\binclude/i.test(query)) return false;
  return (/\binclud(?:e|ed|ing)\b/i.test(query) && /\b(?:fuel|surcharge)\b/i.test(query))
    || /\ball-in\b/i.test(query)
    || /\bwith the fuel surcharge\b/i.test(query);
}

function wantsFuelOnly(query: string): boolean {
  return /\bfuel surcharge\b/i.test(query)
    && !/\b(?:flat rate|ground advantage|priority mail|envelope|box|stamp|letter|postcard)\b/i.test(query);
}

function wantsCommercial(query: string): boolean {
  if (/\bnot commercial\b/i.test(query)) return false;
  return /\b(?:commercial|click-n-ship|click n ship|online label)\b/i.test(query);
}

function wantsRoleGap(query: string): boolean {
  if (!wantsCommercial(query)) return false;
  return /\b(?:cheaper|savings)\b/i.test(query)
    || /\bthan (?:the )?(?:retail|post office|counter)\b/i.test(query)
    || /\bvs\.? retail\b/i.test(query)
    || /\bversus retail\b/i.test(query)
    || /\bminus retail\b/i.test(query);
}

function wantsChange(query: string): boolean {
  return /\b(?:change|changed|unchanged)\b/i.test(query) && !/\bhow much more\b/i.test(query);
}

function wantsListDiff(query: string): boolean {
  if (wantsRoleGap(query)) return false;
  return /\b(?:difference|minus)\b/i.test(query)
    || /\bhow much more\b/i.test(query)
    || (/\bmore\b/i.test(query) && /\bthan\b/i.test(query));
}

function piecesAsked(query: string): number | undefined {
  const match = query.match(/\b(\d{1,3})(?!\s*(?:oz|ounce|ounces|lb|lbs|pound|pounds|zone)\b)(?:\s+[a-z0-9/-]+){0,8}?\s+(?:stamps|stamped letters|metered letters|postcards|flat rate envelopes|envelopes|boxes|pieces|parcels|surcharges|labels)\b/i);
  if (!match) return undefined;
  const count = Number(match[1]);
  return count >= 2 && count <= 100 ? count : undefined;
}

function zoneAsked(query: string): number | undefined {
  const match = query.match(/\bzone\s*(\d+)\b/i);
  if (!match) return undefined;
  return Number(match[1]);
}

function weightAsked(query: string): '4 oz' | '1 lb' | 'other' | undefined {
  const ounces = query.match(/\b(\d+)\s*(?:oz|ounce|ounces)\b/i);
  const pounds = query.match(/\b(\d+)\s*(?:lb|lbs|pound|pounds)\b/i) || (/\bone pound\b/i.test(query) ? ['', '1'] as RegExpMatchArray : null);
  if (ounces && Number(ounces[1]) === 4 && !pounds) return '4 oz';
  if (pounds && Number(pounds[1]) === 1 && !ounces) return '1 lb';
  if (ounces || pounds) return 'other';
  return undefined;
}

type Found =
  | { kind: 'flat'; row: FlatRow }
  | { kind: 'zone'; name: string; quad: Quad }
  | { kind: 'letters' }
  | { kind: 'missing' };

function findFlat(id: string): FlatRow | undefined {
  return FLAT.find((row) => row.id === id);
}

function findZone(service: ZoneSheet['service'], weight: '4 oz' | '1 lb', zone: number): Found {
  if (zone < 1 || zone > 9) return { kind: 'missing' };
  const sheet = ZONE_SHEETS.find((item) => item.service === service && item.weight === weight);
  const quad = sheet?.zones[zone - 1];
  if (!sheet || !quad) return { kind: 'missing' };
  return { kind: 'zone', name: `USPS ${service}, ${weight}, Zone ${zone}`, quad };
}

function productAsked(query: string): Found {
  const q = query.toLowerCase();
  if (/nonmachinable/.test(q)) {
    const row = findFlat('nonmachinable');
    return row ? { kind: 'flat', row } : { kind: 'missing' };
  }
  if (/postcard/.test(q)) {
    const row = findFlat('postcard');
    return row ? { kind: 'flat', row } : { kind: 'missing' };
  }
  const letters = /\bletter\b/.test(q) || /\bstamp/.test(q);
  const stamped = /\bstamped\b|\bstamp\b|\bstamps\b|forever/.test(q) || (letters && !/metered/.test(q) && !/flat rate/.test(q));
  const metered = /metered/.test(q);
  if (stamped && metered) return { kind: 'letters' };
  if (metered) {
    const row = findFlat('letter-metered');
    return row ? { kind: 'flat', row } : { kind: 'missing' };
  }
  if (stamped && !/flat rate/.test(q)) {
    const row = findFlat('letter-stamped');
    return row ? { kind: 'flat', row } : { kind: 'missing' };
  }
  if (/apo|fpo|dpo/.test(q)) {
    const row = findFlat('pm-apo-frb');
    return row ? { kind: 'flat', row } : { kind: 'missing' };
  }
  if (/express/.test(q) && /flat rate/.test(q)) {
    if (/legal|padded/.test(q)) return { kind: 'missing' };
    const row = findFlat('pme-fre');
    return row ? { kind: 'flat', row } : { kind: 'missing' };
  }
  const zone = zoneAsked(query);
  const weight = weightAsked(query);
  if (/ground advantage/.test(q)) {
    if (weight === 'other') return { kind: 'missing' };
    if (zone !== undefined && weight === undefined) return { kind: 'missing' };
    const picked = weight === '1 lb' ? '1 lb' : '4 oz';
    return findZone('Ground Advantage', picked, zone ?? 1);
  }
  if (/legal/.test(q) && /flat rate/.test(q)) {
    const row = findFlat('pm-legal-fre');
    return row ? { kind: 'flat', row } : { kind: 'missing' };
  }
  if (/padded/.test(q) && /flat rate/.test(q)) {
    const row = findFlat('pm-padded-fre');
    return row ? { kind: 'flat', row } : { kind: 'missing' };
  }
  if (/small/.test(q) && /flat rate/.test(q)) {
    const row = findFlat('pm-small-frb');
    return row ? { kind: 'flat', row } : { kind: 'missing' };
  }
  if (/medium/.test(q) && /flat rate/.test(q)) {
    const row = findFlat('pm-medium-frb');
    return row ? { kind: 'flat', row } : { kind: 'missing' };
  }
  if (/large/.test(q) && /flat rate/.test(q)) {
    const row = findFlat('pm-large-frb');
    return row ? { kind: 'flat', row } : { kind: 'missing' };
  }
  if (/flat rate/.test(q) && /envelope/.test(q)) {
    const row = findFlat('pm-fre');
    return row ? { kind: 'flat', row } : { kind: 'missing' };
  }
  if (/priority mail/.test(q) && !/flat rate/.test(q)) {
    if (weight === 'other' || weight === '4 oz') return { kind: 'missing' };
    if (zone !== undefined && weight !== '1 lb' && !/\bzone\s*1\b/i.test(query)) return { kind: 'missing' };
    if (weight === '1 lb' || zone !== undefined || /\bone pound\b/i.test(query)) {
      return findZone('Priority Mail', '1 lb', zone ?? 1);
    }
    return { kind: 'missing' };
  }
  return { kind: 'missing' };
}

export function postageMissing(query: string): string {
  if (wantsJanuary(query)) {
    if (wantsCommercial(query)) return 'That commercial January 17, 2027 price is not in the checked list. There is no price.';
    const found = productAsked(query);
    if (found.kind === 'zone') return 'That January 17, 2027 weight and zone are not in the checked list. There is no price.';
    return 'That January 17, 2027 price is not in the checked list. There is no price.';
  }
  if (wantsCommercial(query) && !wantsRoleGap(query)) {
    const found = productAsked(query);
    if (found.kind === 'flat' && found.row.commercialHoliday === undefined) {
      return 'That commercial price is not in the checked list. There is no price.';
    }
  }
  const zone = zoneAsked(query);
  const weight = weightAsked(query);
  if (zone !== undefined || weight === 'other') return 'That weight and zone are not in the checked list. There is no price.';
  return 'That postage product is not in the checked list. There is no price.';
}

function fuelQuote(): PostageQuote {
  return {
    id: 'fuel-surcharge',
    kind: 'january',
    heroCents: 1100,
    hero: '11.00%',
    plan: 'fuel surcharge, separate',
    sentence: 'The fuel surcharge begins January 17, 2027. For January 17, 2027 through January 23, 2027, Priority Mail Express and Priority Mail are 11.00%, and USPS Ground Advantage and Parcel Select are 11.00%. It is assessed on retail and commercial package pieces. It is not added to a letter. From ' + FUEL_PAGE + '. Checked ' + checked() + '.',
    url: FUEL_PAGE,
  };
}

function januaryQuote(query: string, found: Found): PostageQuote | undefined {
  if (wantsCommercial(query)) return undefined;
  if (found.kind === 'flat' && found.row.id === 'postcard') {
    return {
      id: 'postcard',
      kind: 'january',
      heroCents: found.row.retailHoliday,
      hero: money(found.row.retailHoliday),
      plan: 'unchanged',
      sentence: `No. The November 12, 2026 newsroom post says no changes are made to the price of stamps. The postcard stays ${money(found.row.retailHoliday)}. There is no fuel surcharge on a postcard. From ${STAMP_NEWS}. Fuel surcharge from ${FUEL_PAGE}. Checked ${checked()}.`,
      url: STAMP_NEWS,
    };
  }
  if (found.kind === 'letters' || (found.kind === 'flat' && (found.row.id === 'letter-stamped' || found.row.id === 'letter-metered'))) {
    const stamped = findFlat('letter-stamped')!;
    const metered = findFlat('letter-metered')!;
    return {
      id: found.kind === 'letters' ? 'letters' : found.row.id,
      kind: 'january',
      heroCents: stamped.retailHoliday,
      hero: money(stamped.retailHoliday),
      plan: 'unchanged',
      sentence: `No. The November 12, 2026 newsroom post says no changes are made to the price of stamps. The 1 oz stamped letter stays ${money(stamped.retailHoliday)}. The 1 oz metered letter stays ${money(metered.retailHoliday)}. There is no fuel surcharge on a letter. From ${STAMP_NEWS}. Fuel surcharge from ${FUEL_PAGE}. Checked ${checked()}.`,
      url: STAMP_NEWS,
    };
  }
  if (found.kind !== 'flat' || found.row.retailJanuary === undefined) return undefined;
  const base = found.row.retailJanuary;
  const count = piecesAsked(query);
  if (count !== undefined && !wantsAllIn(query)) {
    const total = base * count;
    return {
      id: found.row.id,
      kind: 'total',
      heroCents: total,
      hero: money(total),
      plan: `${count} pieces`,
      sentence: `Computed: ${count} × ${money(base)} = ${money(total)}. Each figure is the January 17, 2027 retail base, not the July 12, 2026 price. The 11.00% fuel surcharge is separate and is not in this total. ${sources('january')}`,
      url: JANUARY_PAGE,
    };
  }
  if (wantsAllIn(query)) {
    const allIn = computedAllIn(base);
    return {
      id: found.row.id,
      kind: 'total',
      heroCents: base,
      hero: allIn,
      plan: 'computed, not a posted price',
      sentence: `Computed: ${money(base)} × 1.11 = ${allIn}. The January 17, 2027 retail base is ${money(base)}. The 11.00% fuel surcharge is separate, for January 17, 2027 through January 23, 2027. That computed amount is not a posted price. USPS has not published the rounding. This is not the July 12, 2026 price. ${sources('january')}`,
      url: JANUARY_PAGE,
    };
  }
  const lead = wantsSurchargeQuestion(query)
    ? `No. ${januaryBody(found.row.name, base)}`
    : januaryBody(found.row.name, base);
  return {
    id: found.row.id,
    kind: 'january',
    heroCents: base,
    hero: money(base),
    plan: 'January 17, 2027 retail base',
    sentence: `${lead} ${sources('january')}`,
    url: JANUARY_PAGE,
  };
}

function wantsSurchargeQuestion(query: string): boolean {
  return /\b(?:include|included|including|surcharge)\b/i.test(query);
}

function quoteFromUnit(id: string, name: string, role: Role, list: ListName, unit: number, detail: string): PostageQuote {
  const asked = `The ${list === 'holiday' ? 'current' : 'regular'} ${roleWord(role)} price of ${name} is ${money(unit)}, the ${roleWord(role)} ${listWord(list)}.`;
  return {
    id,
    kind: list,
    heroCents: unit,
    hero: money(unit),
    plan: `${roleWord(role)} ${list === 'holiday' ? 'holiday' : 'regular'} price`,
    sentence: `${asked} ${detail} ${sources(list)}`,
    url: list === 'holiday' ? HOLIDAY_PAGE : REGULAR_PAGE,
  };
}

export function postageQuote(query: string): PostageQuote | undefined {
  if (wantsFuelOnly(query)) return fuelQuote();
  const found = productAsked(query);
  if (found.kind === 'missing') {
    if (/\bfuel surcharge\b/i.test(query)) return fuelQuote();
    return undefined;
  }
  if (wantsJanuary(query)) return januaryQuote(query, found);
  const list: ListName = wantsRegular(query) ? 'regular' : 'holiday';
  const role: Role = wantsCommercial(query) ? 'commercial' : 'retail';
  const count = piecesAsked(query);
  if (found.kind === 'letters') {
    const stamped = findFlat('letter-stamped')!;
    const metered = findFlat('letter-metered')!;
    const stampedCents = flatCents(stamped, 'retail', list)!;
    const meteredCents = flatCents(metered, 'retail', list)!;
    if (wantsCommercial(query)) return undefined;
    return {
      id: 'letters',
      kind: 'letters',
      heroCents: stampedCents,
      hero: money(stampedCents),
      plan: 'stamped and metered',
      sentence: `The 1 oz stamped letter is ${money(stampedCents)}. The 1 oz metered letter is ${money(meteredCents)}. They are stated separately. Both figures are the retail ${listWord(list)}. ${sources(list)}`,
      url: list === 'holiday' ? HOLIDAY_PAGE : REGULAR_PAGE,
    };
  }
  const unitOf = (whichRole: Role, whichList: ListName): number | undefined => {
    if (found.kind === 'flat') return flatCents(found.row, whichRole, whichList);
    return quadCents(found.quad, whichRole, whichList);
  };
  const name = found.kind === 'flat' ? found.row.name : found.name;
  const id = found.kind === 'flat' ? found.row.id : name;
  const detail = found.kind === 'flat' ? flatPrices(found.row) : fourPrices(found.quad);
  if (role === 'commercial' && unitOf('commercial', 'holiday') === undefined) return undefined;
  if (wantsChange(query) && found.kind === 'flat') {
    const holiday = unitOf(role, 'holiday');
    const regular = unitOf(role, 'regular');
    if (holiday === undefined || regular === undefined) return undefined;
    const changed = holiday !== regular;
    return {
      id,
      kind: 'change',
      heroCents: holiday,
      hero: money(holiday),
      plan: changed ? 'changed' : 'unchanged',
      sentence: changed
        ? `Yes. The ${roleWord(role)} holiday price (${HOLIDAY_WINDOW}) of a ${name} is ${money(holiday)}. The ${roleWord(role)} regular price (${REGULAR_LIST}) is ${money(regular)}. ${sources('both')}`
        : `No. The ${roleWord(role)} price of a ${name} is ${money(holiday)} on the holiday list (${HOLIDAY_WINDOW}) and ${money(regular)} on the ${REGULAR_LIST}. ${sources('both')}`,
      url: HOLIDAY_PAGE,
    };
  }
  if (count !== undefined && wantsRoleGap(query)) {
    const retail = unitOf('retail', list);
    const commercial = unitOf('commercial', list);
    if (retail === undefined || commercial === undefined) return undefined;
    const gap = (retail - commercial) * count;
    return {
      id,
      kind: 'total',
      heroCents: gap,
      hero: money(gap),
      plan: `${count} pieces`,
      sentence: `Computed: ${count} × ${money(retail - commercial)} = ${money(gap)}. That is the ${roleWord('retail')} price minus the commercial price for a ${name}, ${count} times, on the ${listWord(list)}. ${sources(list)}`,
      url: list === 'holiday' ? HOLIDAY_PAGE : REGULAR_PAGE,
    };
  }
  if (wantsRoleGap(query)) {
    const retail = unitOf('retail', list);
    const commercial = unitOf('commercial', list);
    if (retail === undefined || commercial === undefined) return undefined;
    const gap = retail - commercial;
    return {
      id,
      kind: 'role',
      heroCents: gap,
      hero: money(gap),
      plan: 'retail minus commercial',
      sentence: `Computed: retail ${money(retail)} − commercial ${money(commercial)} = ${money(gap)}. The ${roleWord('retail')} ${listWord(list)} of a ${name} minus the commercial price. ${sources(list)}`,
      url: list === 'holiday' ? HOLIDAY_PAGE : REGULAR_PAGE,
    };
  }
  if (count !== undefined && wantsListDiff(query)) {
    const holiday = unitOf(role, 'holiday');
    const regular = unitOf(role, 'regular');
    if (holiday === undefined || regular === undefined) return undefined;
    const gap = (holiday - regular) * count;
    return {
      id,
      kind: 'total',
      heroCents: gap,
      hero: money(gap),
      plan: `${count} pieces`,
      sentence: `Computed: ${count} × ${money(holiday - regular)} = ${money(gap)}. That is the ${roleWord(role)} holiday price minus the ${roleWord(role)} regular price for a ${name}, ${count} times. ${sources('both')}`,
      url: HOLIDAY_PAGE,
    };
  }
  if (count !== undefined) {
    const unit = unitOf(role, list);
    if (unit === undefined) return undefined;
    const total = unit * count;
    return {
      id,
      kind: 'total',
      heroCents: total,
      hero: money(total),
      plan: `${count} pieces`,
      sentence: `Computed: ${count} × ${money(unit)} = ${money(total)}. Each ${name} is ${money(unit)}, the ${roleWord(role)} ${listWord(list)}. ${sources(list)}`,
      url: list === 'holiday' ? HOLIDAY_PAGE : REGULAR_PAGE,
    };
  }
  if (wantsListDiff(query)) {
    const holiday = unitOf(role, 'holiday');
    const regular = unitOf(role, 'regular');
    if (holiday === undefined || regular === undefined) return undefined;
    const gap = holiday - regular;
    return {
      id,
      kind: 'diff',
      heroCents: gap,
      hero: money(gap),
      plan: 'holiday minus regular',
      sentence: `Computed: ${money(holiday)} − ${money(regular)} = ${money(gap)}. The ${roleWord(role)} holiday price (${HOLIDAY_WINDOW}) of a ${name} minus the ${roleWord(role)} regular price (${REGULAR_LIST}). ${sources('both')}`,
      url: HOLIDAY_PAGE,
    };
  }
  const unit = unitOf(role, list);
  if (unit === undefined) return undefined;
  return quoteFromUnit(id, `a ${name}`, role, list, unit, detail);
}
