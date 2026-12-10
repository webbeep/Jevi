/**
 * USPS competitive shipping changes read on December 10, 2026 from three pages only:
 * the November 12, 2026 newsroom post, Federal Register 2026-23595, and Federal Register 2026-24730.
 * A dollar those pages do not state is not stored. The Forever stamp price is one of those.
 */

import { checkedLabel } from './pricePage';

export const USPS_2027_CHECKED = '2026-12-10';
export const USPS_NEWS = 'https://about.usps.com/newsroom/national-releases/2026/1112-usps-recommends-shipping-price-adjustments-for-2027.htm';
export const USPS_23595 = 'https://www.federalregister.gov/documents/2026/11/19/2026-23595/domestic-competitive-products-pricing-and-mailing-standards-changes';
export const USPS_24730 = 'https://www.federalregister.gov/documents/full_text/text/2026/12/07/2026-24730.txt';

const NEWS_TEXT = 'The adjustments would raise domestic shipping services prices 5.9 percent on average for Priority Mail service, Priority Mail Express, USPS Ground Advantage and Parcel Select. The changes will take effect on January 17, 2027. The Postal Service will also convert the 8 percent transportation-related price change implemented in April of this year to a permanent 8 percent fuel surcharge, plus an additional 3 percent given the recent further elevation of fuel prices for a total of 11 percent. The surcharge will not impact international products at this time. No changes are made to the price of stamps. The adjustments will raise prices by an average of 7.9 percent for Priority Mail Express International, Priority Mail International, First-Class Package International Service, and International Priority Airmail.';

const FR_23595_TEXT = 'Effective Date: January 17, 2027. Overall, Priority Mail Express prices will increase 5.9 percent. Overall, Priority Mail prices will increase 5.9 percent. Overall, USPS Ground Advantage prices will increase 5.9 percent. The prices for Parcel Select Destination Entry will increase an average of 5.9 percent. The prices for USPS Connect Local will increase 6.0 percent. The Postal Service is implementing a Fuel Surcharge. The Fuel Surcharge will be assessed on all retail and commercial priced Priority Mail Express, Priority Mail, and USPS Ground Advantage pieces, including USPS Returns, and Parcel Select pieces (except for USPS Connect Local). In its initial phase, the Fuel Surcharge will be set at 11 percent across applicable products.';

const FR_24730_TEXT = 'Effective date: January 17, 2027. Overall, the Priority Mail Express price change represents a 5.9 percent increase on average. On average, Priority Mail prices will be increased by 5.9 percent. On average, Parcel Select prices as a whole will increase 5.9 percent. For Connect Local, the average price increase is 6.0 percent. Overall, USPS Ground Advantage prices will increase 5.9 percent on average. New for 2027, the Postal Service is introducing a permanent fuel surcharge, set at a flat 11 percent for all packages. The overall increase for Priority Mail Express International will be 7.9 percent. The overall increase for Priority Mail International will be 7.9 percent. Published prices for International Priority Airmail will increase by an average of 7.9 percent. The overall increase for First-Class Package International Service prices will be 7.9 percent.';

const SOURCE = `${NEWS_TEXT} ${FR_23595_TEXT} ${FR_24730_TEXT}`;

export interface UspsQuote {
  id: string;
  hero: string;
  plan: string;
  sentence: string;
  url: string;
  snapshot: string;
}

function checked(): string {
  return checkedLabel(USPS_2027_CHECKED);
}

const AVERAGE = `USPS recommends a 5.9 percent average increase for Priority Mail, Priority Mail Express, USPS Ground Advantage, and Parcel Select, effective January 17, 2027. Federal Register 2026-23595 and Federal Register 2026-24730 each state 5.9 percent for those products. USPS Connect Local increases 6.0 percent in both documents, not 5.9 percent. From ${USPS_NEWS}. Also ${USPS_23595}. Also ${USPS_24730}. Checked ${checked()}.`;

const FUEL = `The November 12, 2026 newsroom post converts the April 8 percent transportation-related price change to a permanent 8 percent fuel surcharge, plus 3 percent, for a total of 11 percent. It does not apply to international products at this time. Federal Register 2026-24730 introduces a permanent fuel surcharge set at a flat 11 percent. Federal Register 2026-23595 sets the initial Fuel Surcharge at 11 percent of base postage on retail and commercial Priority Mail Express, Priority Mail, USPS Ground Advantage (including USPS Returns), and Parcel Select, except USPS Connect Local. From ${USPS_NEWS}. Also ${USPS_24730}. Also ${USPS_23595}. Checked ${checked()}.`;

const STAMPS = `No changes are made to the price of stamps. The November 12, 2026 newsroom post states that and does not state a Forever stamp price. Federal Register 2026-23595 and Federal Register 2026-24730 do not state a Forever stamp price. From ${USPS_NEWS}. Checked ${checked()}.`;

const INTERNATIONAL = `International competitive prices rise 7.9 percent on average for Priority Mail Express International, Priority Mail International, First-Class Package International Service, and International Priority Airmail. The November 12, 2026 newsroom post states that average. Federal Register 2026-24730 states a 7.9 percent overall increase for each of those four. From ${USPS_NEWS}. Also ${USPS_24730}. Checked ${checked()}.`;

const CONNECT = `USPS Connect Local prices increase 6.0 percent, effective January 17, 2027. Federal Register 2026-23595 and Federal Register 2026-24730 both state 6.0 percent. That is not the 5.9 percent average for Priority Mail, Priority Mail Express, USPS Ground Advantage, and Parcel Select. Federal Register 2026-23595 excepts USPS Connect Local from the Fuel Surcharge. From ${USPS_23595}. Also ${USPS_24730}. Checked ${checked()}.`;

export function usps2027Ask(query: string): boolean {
  const text = query.toLowerCase();
  // A retail piece price stays on the postage list. This catalog is the 2027 average, the permanent surcharge, and the stamp notice.
  if (/\b(?:flat rate|envelope|\bbox\b|\bzone\b|letter|postcard|metered|ounce|including the fuel|include the fuel)\b/.test(text)) return false;
  if (/\bfrom january\s+17\b/.test(text) && /\bthrough\b/.test(text)) return false;
  if (/2026-23595|2026-24730/.test(text)) return true;
  const actor = /\b(?:usps|u\.s\. postal|postal service|priority mail|ground advantage|parcel select)\b/.test(text);
  const stamps = /(?:forever stamp|price of stamps)/.test(text);
  if (!actor && !stamps) return false;
  const notice = /\b2027\b|november 12/.test(text);
  if (notice && /recommend|average|percent|5\.9|7\.9|6\.0|permanent|fuel surcharge|connect local|price of stamps|forever stamp|international|price adjustment|competitive/.test(text)) return true;
  if (/permanent fuel/.test(text)) return true;
  if (/connect local/.test(text) && /increase|percent|surcharge|2027/.test(text)) return true;
  if (stamps && /2027|november 12|recommend/.test(text)) return true;
  if (/recommend/.test(text) && /5\.9|7\.9|shipping|priority mail|ground advantage|parcel select|international/.test(text)) return true;
  if (/\b7\.9\b/.test(text) || (/\binternational\b/.test(text) && /\b(?:average|percent)\b/.test(text) && actor)) return true;
  if (/\b5\.9\b/.test(text) && actor) return true;
  if (/price adjustment/.test(text) && actor) return true;
  return false;
}

function citedUrl(query: string, fallback: string): string {
  const text = query.toLowerCase();
  const later = /2026-24730/.test(text);
  const earlier = /2026-23595/.test(text);
  if (!later && !earlier && /november 12|newsroom/.test(text)) return USPS_NEWS;
  if (!later && !earlier && /international/.test(text) && /fuel|surcharge/.test(text)) return USPS_NEWS;
  if (later && !earlier) return USPS_24730;
  if (earlier && !later) return USPS_23595;
  return fallback;
}

export function usps2027Quote(query: string): UspsQuote {
  const text = query.toLowerCase();
  const quote = (/(?:forever stamp|price of stamps)/.test(text))
    ? { id: 'stamps', hero: 'No change', plan: 'stamps', sentence: STAMPS, url: USPS_NEWS, snapshot: SOURCE }
    : /connect local/.test(text)
      ? { id: 'connect-local', hero: '6.0 percent', plan: 'USPS Connect Local', sentence: CONNECT, url: USPS_23595, snapshot: SOURCE }
      : /fuel|surcharge/.test(text)
        ? { id: 'fuel', hero: '11 percent', plan: 'permanent fuel surcharge', sentence: FUEL, url: USPS_24730, snapshot: SOURCE }
        : (/\b7\.9\b/.test(text) || /international/.test(text))
          ? { id: 'international', hero: '7.9 percent', plan: 'international', sentence: INTERNATIONAL, url: USPS_NEWS, snapshot: SOURCE }
          : { id: 'average', hero: '5.9 percent', plan: 'competitive packages', sentence: AVERAGE, url: USPS_NEWS, snapshot: SOURCE };
  return { ...quote, url: citedUrl(query, quote.url) };
}

export function uspsAskedPages(): { slug: string; question: string; answer: string; url: string }[] {
  return [{
    slug: 'usps-2027-shipping',
    question: 'What shipping price adjustment does USPS recommend for January 17, 2027?',
    answer: AVERAGE,
    url: USPS_NEWS,
  }];
}

export function uspsSourceText(): string {
  return SOURCE;
}
