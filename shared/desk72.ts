/**
 * Figures read from Federal Register text.
 * The 2026-12-09 reading covers public-inspection documents scheduled for December 9, plus documents published December 7 and December 8.
 * The 2026-12-11 reading is the groundfish cost-recovery notice on the current public-inspection list.
 * A sentence names the filing, the publication date, and the effective date.
 */

import { checkedLabel } from './pricePage';

export const DESK_CHECKED = '2026-12-09';
const TODAY = '2026-12-09';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const;

const FILED_DEC4 = 'December 4, 2026, at 8:45 a.m. Eastern Time';
const FILED_DEC7 = 'December 7, 2026, at 8:45 a.m. Eastern Time';
const FILED_DEC8 = 'December 8, 2026, at 8:45 a.m. Eastern Time';

export type DeskBucket = 'pi' | 'day' | 'older';
type DeskMode = 'change' | 'year' | 'rate';

interface DeskRow {
  id: string;
  name: string;
  bucket: DeskBucket;
  mode: DeskMode;
  prior: string | null;
  next: string;
  effectiveOn: string;
  publishesOn: string;
  filedOn: string;
  filedSort: string;
  url: string;
  piUrl: string;
  note?: string;
  checkedOn?: string;
}

export interface DeskQuote {
  id: string;
  name: string;
  bucket: DeskBucket;
  hero: string;
  plan: string;
  sentence: string;
  url: string;
}

const TXSE = 'https://www.federalregister.gov/public-inspection/2026-24904/self-regulatory-organizations-proposed-rule-changes-texas-stock-exchange-llc';
const CITRUS = 'https://www.federalregister.gov/documents/2026/12/08/2026-24827/oranges-and-grapefruit-grown-in-lower-rio-grande-valley-in-texas-increased-assessment-rate';
const CITRUS_PI = 'https://www.federalregister.gov/public-inspection/2026-24827/increased-assessment-rate-oranges-and-grapefruit-grown-in-lower-rio-grande-valley-in-texas';
const NASDAQ = 'https://www.federalregister.gov/documents/2026/12/08/2026-24812/self-regulatory-organizations-the-nasdaq-stock-market-llc-notice-of-filing-and-immediate';
const NASDAQ_PI = 'https://www.federalregister.gov/public-inspection/2026-24812/self-regulatory-organizations-proposed-rule-changes-the-nasdaq-stock-market-llc';
const WEB = 'https://www.federalregister.gov/documents/2026/12/07/2026-24792/cost-of-living-adjustment-to-royalty-rates-for-webcaster-statutory-license';
const WEB_PI = 'https://www.federalregister.gov/public-inspection/2026-24792/cost-of-living-adjustment-to-royalty-rates-for-webcaster-statutory-license';
const ISE = 'https://www.federalregister.gov/documents/2026/12/07/2026-24716/self-regulatory-organizations-nasdaq-ise-llc-notice-of-filing-and-immediate-effectiveness-of-a';
const ISE_PI = 'https://www.federalregister.gov/public-inspection/2026-24716/self-regulatory-organizations-proposed-rule-changes-nasdaq-ise-llc';
const USPS = 'https://www.federalregister.gov/documents/2026/12/07/2026-24730/change-in-rates-and-classifications-of-general-applicability-for-competitive-products';
const USPS_PI = 'https://www.federalregister.gov/public-inspection/2026-24730/change-in-rates-and-classifications-of-general-applicability-for-competitive-products';
const CBOE = 'https://www.federalregister.gov/documents/2026/12/07/2026-24717/self-regulatory-organizations-cboe-exchange-inc-notice-of-filing-and-immediate-effectiveness-of-a';
const CBOE_PI = 'https://www.federalregister.gov/public-inspection/2026-24717/self-regulatory-organizations-proposed-rule-changes-cboe-exchange-inc';

interface Band {
  key: string;
  label: string;
  test: RegExp;
  prior: string;
  next: string;
}

function annual(
  id: string,
  name: string,
  bands: readonly Band[],
): DeskRow[] {
  return bands.map((band) => ({
    id: `${id}-${band.key}`,
    name: `${name}, ${band.label}`,
    bucket: 'day',
    mode: 'change',
    prior: band.prior,
    next: band.next,
    effectiveOn: '2027-01-01',
    publishesOn: '2026-12-08',
    filedOn: FILED_DEC7,
    filedSort: '2026-12-07T08:45:00-05:00',
    url: NASDAQ,
    piUrl: NASDAQ_PI,
  }));
}

const GLOBAL_EQUITY: readonly Band[] = [
  { key: '10', label: 'up to 10 million shares', test: /up to 10 million/i, prior: '$59,500', next: '$63,000' },
  { key: '50', label: '10+ to 50 million shares', test: /10\+ to 50 million|10 million to 50 million/i, prior: '$72,500', next: '$75,500' },
  { key: '75', label: '50+ to 75 million shares', test: /50\+ to 75 million|50 million to 75 million/i, prior: '$86,500', next: '$87,000' },
  { key: '100', label: '75+ to 100 million shares', test: /75\+ to 100 million|75 million to 100 million/i, prior: '$116,000', next: '$117,000' },
  { key: '125', label: '100+ to 125 million shares', test: /100\+ to 125 million|100 million to 125 million/i, prior: '$144,000', next: '$145,000' },
  { key: '150', label: '125+ to 150 million shares', test: /125\+ to 150 million|125 million to 150 million/i, prior: '$170,000', next: '$176,000' },
  { key: 'over150', label: 'over 150 million shares', test: /over 150 million|more than 150 million/i, prior: '$199,000', next: '$205,000' },
];

const GLOBAL_ADR: readonly Band[] = [
  { key: '10', label: 'up to 10 million ADRs', test: /up to 10 million/i, prior: '$59,500', next: '$63,000' },
  { key: '50', label: '10+ to 50 million ADRs', test: /10\+ to 50 million|10 million to 50 million/i, prior: '$66,000', next: '$68,500' },
  { key: '75', label: '50+ to 75 million ADRs', test: /50\+ to 75 million|50 million to 75 million/i, prior: '$78,500', next: '$81,500' },
  { key: 'over75', label: 'over 75 million ADRs', test: /over 75 million|more than 75 million/i, prior: '$104,500', next: '$108,500' },
];

const CLOSED_END: readonly Band[] = [
  { key: '50', label: 'up to 50 million shares', test: /up to 50 million/i, prior: '$38,000', next: '$39,500' },
  { key: '100', label: '50+ to 100 million shares', test: /50\+ to 100 million|50 million to 100 million/i, prior: '$61,500', next: '$63,500' },
  { key: '250', label: '100+ to 250 million shares', test: /100\+ to 250 million|100 million to 250 million/i, prior: '$91,500', next: '$94,500' },
  { key: 'over250', label: 'over 250 million shares', test: /over 250 million|more than 250 million/i, prior: '$122,000', next: '$126,000' },
];

const GLOBAL_LP: readonly Band[] = [
  { key: '75', label: 'up to 75 million shares', test: /up to 75 million/i, prior: '$46,000', next: '$47,500' },
  { key: '100', label: '75+ to 100 million shares', test: /75\+ to 100 million|75 million to 100 million/i, prior: '$61,500', next: '$63,500' },
  { key: '125', label: '100+ to 125 million shares', test: /100\+ to 125 million|100 million to 125 million/i, prior: '$75,500', next: '$78,000' },
  { key: '150', label: '125+ to 150 million shares', test: /125\+ to 150 million|125 million to 150 million/i, prior: '$82,000', next: '$85,000' },
  { key: 'over150', label: 'over 150 million shares', test: /over 150 million|more than 150 million/i, prior: '$94,500', next: '$98,000' },
];

const SEEDS: readonly Band[] = [
  { key: '5', label: 'up to 5 million shares', test: /up to 5 million/i, prior: '$16,500', next: '$17,500' },
  { key: '10', label: '5+ to 10 million shares', test: /5\+ to 10 million|5 million to 10 million/i, prior: '$19,500', next: '$20,500' },
  { key: '25', label: '10+ to 25 million shares', test: /10\+ to 25 million|10 million to 25 million/i, prior: '$22,000', next: '$23,000' },
  { key: '50', label: '25+ to 50 million shares', test: /25\+ to 50 million|25 million to 50 million/i, prior: '$25,000', next: '$26,000' },
  { key: 'over50', label: 'over 50 million shares', test: /over 50 million|more than 50 million/i, prior: '$32,500', next: '$34,000' },
];

const CAPITAL_EQUITY: readonly Band[] = [
  { key: '10', label: 'up to 10 million shares', test: /up to 10 million/i, prior: '$56,000', next: '$59,500' },
  { key: '50', label: '10+ to 50 million shares', test: /10\+ to 50 million|10 million to 50 million/i, prior: '$72,500', next: '$75,500' },
  { key: 'over50', label: 'over 50 million shares', test: /over 50 million|more than 50 million/i, prior: '$86,500', next: '$87,000' },
];

const CAPITAL_ADR: readonly Band[] = [
  { key: '10', label: 'up to 10 million ADRs', test: /up to 10 million/i, prior: '$56,000', next: '$59,500' },
  { key: 'over10', label: 'over 10 million ADRs', test: /over 10 million|more than 10 million/i, prior: '$66,000', next: '$68,500' },
];

const CAPITAL_LP: readonly Band[] = [
  { key: '75', label: 'up to 75 million shares', test: /up to 75 million/i, prior: '$38,000', next: '$39,500' },
  { key: 'over75', label: 'over 75 million shares', test: /over 75 million|more than 75 million/i, prior: '$46,000', next: '$47,500' },
];

const GROUNDFISH = 'https://www.federalregister.gov/public-inspection/2026-25345/fisheries-off-west-coast-states-pacific-coast-groundfish-fishery-trawl-rationalization-program-2027';
const FILED_DEC11 = 'December 11, 2026, at 8:45 a.m. Eastern Time';

const ROWS: readonly DeskRow[] = [
  rowRate('groundfish-ifq', 'Shorebased Individual Fishing Quota Program cost recovery fee for 2027', '3.0 percent', '2027-01-01', '2026-12-14', FILED_DEC11, '2026-12-11T08:45:00-05:00', GROUNDFISH, GROUNDFISH, 'pi', '2026-12-11'),
  rowRate('groundfish-ms', 'MS Co-op Program cost recovery fee for 2027', '1.8 percent', '2027-01-01', '2026-12-14', FILED_DEC11, '2026-12-11T08:45:00-05:00', GROUNDFISH, GROUNDFISH, 'pi', '2026-12-11'),
  rowRate('groundfish-cp', 'C/P Co-op Program cost recovery fee for 2027', '0.1 percent', '2027-01-01', '2026-12-14', FILED_DEC11, '2026-12-11T08:45:00-05:00', GROUNDFISH, GROUNDFISH, 'pi', '2026-12-11'),
  rowRate('groundfish-whiting', 'MS price per pound for Pacific whiting used by the C/P Co-op Program for 2027', '$0.10/lb', '2027-01-01', '2026-12-14', FILED_DEC11, '2026-12-11T08:45:00-05:00', GROUNDFISH, GROUNDFISH, 'pi', '2026-12-11'),
  rowRate('txse-1-quote', 'Texas Stock Exchange Tier I quoting-pool monthly stipend', '$2,500', '2026-11-02', '2026-12-09', FILED_DEC8, '2026-12-08T08:45:00-05:00', TXSE, TXSE, 'pi'),
  rowRate('txse-1-exec', 'Texas Stock Exchange Tier I execution-pool monthly stipend', '$2,500', '2026-11-02', '2026-12-09', FILED_DEC8, '2026-12-08T08:45:00-05:00', TXSE, TXSE, 'pi'),
  rowRate('txse-2-quote', 'Texas Stock Exchange Tier II quoting-pool monthly stipend', '$5,000', '2026-11-02', '2026-12-09', FILED_DEC8, '2026-12-08T08:45:00-05:00', TXSE, TXSE, 'pi'),
  rowRate('txse-2-exec', 'Texas Stock Exchange Tier II execution-pool monthly stipend', '$5,000', '2026-11-02', '2026-12-09', FILED_DEC8, '2026-12-08T08:45:00-05:00', TXSE, TXSE, 'pi'),
  rowRate('txse-3-quote', 'Texas Stock Exchange Tier III quoting-pool monthly stipend', '$10,000', '2026-11-02', '2026-12-09', FILED_DEC8, '2026-12-08T08:45:00-05:00', TXSE, TXSE, 'pi'),
  rowRate('txse-3-exec', 'Texas Stock Exchange Tier III execution-pool monthly stipend', '$10,000', '2026-11-02', '2026-12-09', FILED_DEC8, '2026-12-08T08:45:00-05:00', TXSE, TXSE, 'pi'),
  {
    id: 'citrus',
    name: 'Texas orange and grapefruit assessment per 7/10-bushel carton',
    bucket: 'day',
    mode: 'change',
    prior: '$0.04',
    next: '$0.07',
    effectiveOn: '2027-01-07',
    publishesOn: '2026-12-08',
    filedOn: FILED_DEC7,
    filedSort: '2026-12-07T08:45:00-05:00',
    url: CITRUS,
    piUrl: CITRUS_PI,
  },
  {
    id: 'nasdaq-entry-15',
    name: 'Nasdaq Capital Market entry fee for a first listing of up to 15 million shares',
    bucket: 'day',
    mode: 'change',
    prior: '$50,000',
    next: '$75,000',
    effectiveOn: '2027-01-01',
    publishesOn: '2026-12-08',
    filedOn: FILED_DEC7,
    filedSort: '2026-12-07T08:45:00-05:00',
    url: NASDAQ,
    piUrl: NASDAQ_PI,
    note: 'A company that applies before January 1, 2027, and lists before February 15, 2027, stays on the existing schedule.',
  },
  rowRate('nasdaq-entry-over15', 'Nasdaq Capital Market entry fee for a listing of over 15 million shares', '$75,000', '2027-01-01', '2026-12-08', FILED_DEC7, '2026-12-07T08:45:00-05:00', NASDAQ, NASDAQ_PI, 'day'),
  rowRate('nasdaq-application', 'Nasdaq Capital Market application fee for an additional class of equity securities', '$5,000', '2027-01-01', '2026-12-08', FILED_DEC7, '2026-12-07T08:45:00-05:00', NASDAQ, NASDAQ_PI, 'day'),
  ...annual('nasdaq-global-equity', 'Nasdaq Global Market all-inclusive annual fee for equity securities other than acquisition companies, ADRs, closed-end funds, and limited partnerships', GLOBAL_EQUITY),
  ...annual('nasdaq-global-adr', 'Nasdaq Global Market all-inclusive annual fee for ADRs', GLOBAL_ADR),
  ...annual('nasdaq-cef', 'Nasdaq all-inclusive annual fee for a closed-end fund on any market tier', CLOSED_END),
  ...annual('nasdaq-global-lp', 'Nasdaq Global Market all-inclusive annual fee for limited partnerships', GLOBAL_LP),
  ...annual('nasdaq-seeds', 'Nasdaq Global Market all-inclusive annual fee for SEEDS and other securities', SEEDS),
  ...annual('nasdaq-capital-equity', 'Nasdaq Capital Market all-inclusive annual fee for equity securities other than acquisition companies, ADRs, closed-end funds, and limited partnerships', CAPITAL_EQUITY),
  ...annual('nasdaq-capital-adr', 'Nasdaq Capital Market all-inclusive annual fee for ADRs', CAPITAL_ADR),
  ...annual('nasdaq-capital-lp', 'Nasdaq Capital Market all-inclusive annual fee for limited partnerships', CAPITAL_LP),
  yearRow('web-sub', 'Commercial webcaster royalty per subscription performance', '$0.0032', '$0.0034'),
  yearRow('web-nonsub', 'Commercial webcaster royalty per nonsubscription performance', '$0.0026', '$0.0027'),
  yearRow('web-noncom', 'Noncommercial webcaster royalty per performance above 159,140 ATH in a month', '$0.0026', '$0.0027'),
  yearRow('web-channel', 'Noncommercial webcaster royalty per channel or station per year', '$1,000', '$1,000'),
  {
    id: 'ise-orf',
    name: 'Nasdaq ISE options regulatory fee per contract side',
    bucket: 'older',
    mode: 'change',
    prior: '$0.0070',
    next: '$0.0060',
    effectiveOn: '2026-12-01',
    publishesOn: '2026-12-07',
    filedOn: FILED_DEC4,
    filedSort: '2026-12-04T08:45:00-05:00',
    url: ISE,
    piUrl: ISE_PI,
  },
  {
    id: 'usps-overweight',
    name: 'Fee for deterring overweight or oversized items found in the postal system',
    bucket: 'older',
    mode: 'change',
    prior: '$200.00',
    next: '$400.00',
    effectiveOn: '2027-01-17',
    publishesOn: '2026-12-07',
    filedOn: FILED_DEC4,
    filedSort: '2026-12-04T08:45:00-05:00',
    url: USPS,
    piUrl: USPS_PI,
  },
  rowRate('cboe-kpi', 'Cboe transaction fee per contract for Binary KPI Options', '$0.00', '2026-11-09', '2026-12-07', FILED_DEC4, '2026-12-04T08:45:00-05:00', CBOE, CBOE_PI, 'older'),
  rowRate('cboe-orf', 'Cboe options regulatory fee for Binary KPI Options', '$0.00', '2026-11-09', '2026-12-07', FILED_DEC4, '2026-12-04T08:45:00-05:00', CBOE, CBOE_PI, 'older'),
];

function rowRate(
  id: string,
  name: string,
  next: string,
  effectiveOn: string,
  publishesOn: string,
  filedOn: string,
  filedSort: string,
  url: string,
  piUrl: string,
  bucket: DeskBucket,
  checkedOn?: string,
): DeskRow {
  return { id, name, bucket, mode: 'rate', prior: null, next, effectiveOn, publishesOn, filedOn, filedSort, url, piUrl, ...(checkedOn ? { checkedOn } : {}) };
}

function yearRow(id: string, name: string, prior: string, next: string): DeskRow {
  return {
    id,
    name,
    bucket: 'older',
    mode: 'year',
    prior,
    next,
    effectiveOn: '2026-12-07',
    publishesOn: '2026-12-07',
    filedOn: FILED_DEC4,
    filedSort: '2026-12-04T08:45:00-05:00',
    url: WEB,
    piUrl: WEB_PI,
  };
}

function longDate(iso: string): string {
  const [year, month, day] = iso.split('-').map((part) => Number(part));
  const name = MONTHS[(month ?? 1) - 1] ?? 'January';
  return `${name} ${day}, ${year}`;
}

function dates(row: DeskRow): string {
  return `Filed for public inspection on ${row.filedOn}, publishes ${longDate(row.publishesOn)}, effective ${longDate(row.effectiveOn)}.`;
}

function links(row: DeskRow): string {
  if (row.url === row.piUrl) return `From ${row.url}.`;
  return `From ${row.url}. Public inspection: ${row.piUrl}.`;
}

function figureClause(row: DeskRow): string {
  if (row.mode === 'year' && row.prior) return `${row.prior} for 2026 and ${row.next} for 2027`;
  if (row.mode === 'change' && row.prior) return `${row.prior} before ${longDate(row.effectiveOn)}, and ${row.next} from that date`;
  return row.next;
}

export function deskPageLines(): string[] {
  return [...ROWS]
    .sort((a, b) => b.filedSort.localeCompare(a.filedSort) || b.publishesOn.localeCompare(a.publishesOn) || a.name.localeCompare(b.name))
    .map((row) => {
      const note = row.note ? ` ${row.note}` : '';
      return `${row.name}: ${figureClause(row)}.${note} ${dates(row)} ${links(row)} Checked ${checkedLabel(row.checkedOn ?? DESK_CHECKED)}.`;
    });
}

function otherFigure(row: DeskRow, hero: string): string {
  if (row.mode === 'year' && row.prior && row.prior !== row.next) {
    return hero === row.next ? ` The 2026 figure is ${row.prior}.` : ` The 2027 figure is ${row.next}.`;
  }
  if (row.mode === 'change' && row.prior && hero === row.prior) return ` It changes to ${row.next} on ${longDate(row.effectiveOn)}.`;
  if (row.mode === 'change' && row.prior && hero === row.next) return ` The earlier figure is ${row.prior}.`;
  return '';
}

function heroOf(row: DeskRow, query: string): string {
  if (row.mode === 'rate' || !row.prior) return row.next;
  const asked2027 = /\b2027\b/i.test(query) || /starting january/i.test(query);
  const asked2026 = /\b2026\b/i.test(query);
  const askedPrior = /\b(?:before|previous|prior|old)\b/i.test(query) || /\bwas the\b/i.test(query);
  if (row.mode === 'year') return asked2027 && !asked2026 ? row.next : row.prior;
  if (askedPrior && !asked2027) return row.prior;
  if (asked2027 && !asked2026) return row.next;
  if (row.effectiveOn <= TODAY) return row.next;
  return row.prior;
}

function bandMatch(bands: readonly Band[], query: string): Band | undefined {
  return bands.find((band) => band.test.test(query));
}

function annualMatch(query: string): DeskRow | undefined {
  if (!/\bnasdaq\b/i.test(query) || !/\bannual\b/i.test(query) || !/\bfee\b/i.test(query)) return undefined;
  const capital = /\bcapital\b/i.test(query);
  let id = '';
  let bands: readonly Band[] = GLOBAL_EQUITY;
  if (/\bseeds\b/i.test(query)) {
    id = 'nasdaq-seeds';
    bands = SEEDS;
  } else if (/\badr\b/i.test(query)) {
    id = capital ? 'nasdaq-capital-adr' : 'nasdaq-global-adr';
    bands = capital ? CAPITAL_ADR : GLOBAL_ADR;
  } else if (/limited partnership/i.test(query)) {
    id = capital ? 'nasdaq-capital-lp' : 'nasdaq-global-lp';
    bands = capital ? CAPITAL_LP : GLOBAL_LP;
  } else if (/closed-end|closed end/i.test(query)) {
    id = 'nasdaq-cef';
    bands = CLOSED_END;
  } else if (/\bequity\b/i.test(query) || /\bshares\b/i.test(query)) {
    id = capital ? 'nasdaq-capital-equity' : 'nasdaq-global-equity';
    bands = capital ? CAPITAL_EQUITY : GLOBAL_EQUITY;
  } else {
    return undefined;
  }
  const band = bandMatch(bands, query);
  if (!band) return undefined;
  return ROWS.find((row) => row.id === `${id}-${band.key}`);
}

function pick(query: string): DeskRow | undefined {
  const texas = /texas stock exchange|\btxse\b/i.test(query);
  if (texas && /\btier\b/i.test(query)) {
    const tier = /\btier iii\b/i.test(query) ? '3' : /\btier ii\b/i.test(query) ? '2' : /\btier i\b/i.test(query) ? '1' : '';
    const pool = /\bexecution\b/i.test(query) ? 'exec' : /\bquoting\b/i.test(query) ? 'quote' : '';
    if (tier && pool) return ROWS.find((row) => row.id === `txse-${tier}-${pool}`);
    return undefined;
  }
  if (/\b(?:grapefruit|texas orange|texas citrus)\b/i.test(query) && /\bassessment\b/i.test(query)) {
    return ROWS.find((row) => row.id === 'citrus');
  }
  if (/\bnasdaq\b/i.test(query) && /\bentry fee\b/i.test(query)) {
    if (/over 15 million|more than 15 million/i.test(query)) return ROWS.find((row) => row.id === 'nasdaq-entry-over15');
    if (/up to 15 million|15 million or fewer|under 15 million/i.test(query)) return ROWS.find((row) => row.id === 'nasdaq-entry-15');
    return undefined;
  }
  if (/\bnasdaq\b/i.test(query) && /\bapplication fee\b/i.test(query)) {
    return ROWS.find((row) => row.id === 'nasdaq-application');
  }
  const annualRow = annualMatch(query);
  if (annualRow) return annualRow;
  if (/\bwebcaster\b/i.test(query)) {
    if (/\bnoncommercial\b/i.test(query) && /\b(?:channel|station|per year)\b/i.test(query)) return ROWS.find((row) => row.id === 'web-channel');
    if (/\bnoncommercial\b/i.test(query)) return ROWS.find((row) => row.id === 'web-noncom');
    if (/\bnonsubscription\b/i.test(query)) return ROWS.find((row) => row.id === 'web-nonsub');
    if (/\bsubscription\b/i.test(query)) return ROWS.find((row) => row.id === 'web-sub');
    return undefined;
  }
  if (/\bise\b/i.test(query) && /options regulatory fee|\borf\b/i.test(query)) return ROWS.find((row) => row.id === 'ise-orf');
  if (/\b(?:overweight|oversized)\b/i.test(query) && /\b(?:fee|deterr)/i.test(query)) return ROWS.find((row) => row.id === 'usps-overweight');
  if (/\bcboe\b/i.test(query) && /binary kpi/i.test(query)) {
    if (/regulatory/i.test(query)) return ROWS.find((row) => row.id === 'cboe-orf');
    if (/transaction/i.test(query)) return ROWS.find((row) => row.id === 'cboe-kpi');
  }
  return undefined;
}

export function deskQuote(query: string): DeskQuote | undefined {
  const row = pick(query);
  if (!row) return undefined;
  const hero = heroOf(row, query);
  const note = row.note ? ` ${row.note}` : '';
  return {
    id: row.id,
    name: row.name,
    bucket: row.bucket,
    hero,
    plan: row.bucket === 'pi' ? 'Public inspection' : 'Federal Register',
    sentence: `${row.name}: ${hero}.${otherFigure(row, hero)}${note} ${dates(row)} ${links(row)} Checked ${checkedLabel(row.checkedOn ?? DESK_CHECKED)}.`,
    url: row.url,
  };
}

export function deskAsk(query: string): boolean {
  return deskQuote(query) !== undefined;
}

export interface InspectionFiling {
  number: string;
  filedAt: string;
  publicationDate: string;
}

const HOURS_72 = 72 * 60 * 60 * 1000;

/** True when the filing date or the publication date is inside the 72 hours before now. */
export function filedOrPublishedWithin72(filing: InspectionFiling, now: number): boolean {
  const filed = Date.parse(filing.filedAt);
  if (Number.isFinite(filed) && filed <= now && now - filed <= HOURS_72) return true;
  const published = Date.parse(`${filing.publicationDate.slice(0, 10)}T00:00:00Z`);
  return Number.isFinite(published) && published <= now && now - published <= HOURS_72;
}

/** Stored figures whose document is on the public-inspection list and inside 72 hours. */
export function deskLinesFor(filings: readonly InspectionFiling[], now: number): string[] {
  const open = new Set(filings.filter((filing) => filedOrPublishedWithin72(filing, now)).map((filing) => filing.number));
  return deskPageLines().filter((line) => [...line.matchAll(/\b(20\d{2}-\d+)\b/g)].some((match) => open.has(match[1] ?? '')));
}

export const DESK_FRESH_INTRO = 'Federal Register figures filed or published in the last 72 hours, newest first. A sentence names the filing, the publication date, and the effective date.';
