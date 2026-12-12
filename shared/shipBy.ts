/**
 * Contiguous U.S. recommended send-by dates from the USPS holiday shipping page.
 * Alaska, Hawaii, Puerto Rico, and territories stay off this list.
 */

export const SHIP_BY_PAGE = 'https://www.usps.com/holiday/holiday-shipping-dates.htm';
export const SHIP_BY_CHECKED = '2026-12-12';

export const SHIP_BY_QUOTE = [
  '2026 Holiday Shipping Dates for Contiguous U.S. (Lower 48 States)',
  'Recommended send-by dates for expected delivery before December 25',
  'USPS Ground Advantage Service Thursday, Dec. 17',
  'First-Class Mail Service Thursday, Dec. 17',
  'Priority Mail Service Friday, Dec. 18',
  'Priority Mail Express Service Saturday, Dec. 19',
  'Actual delivery date may vary',
].join('\n');

export const SHIP_BY_ROWS = [
  { service: 'USPS Ground Advantage', date: 'Thursday, Dec. 17' },
  { service: 'First-Class Mail', date: 'Thursday, Dec. 17' },
  { service: 'Priority Mail', date: 'Friday, Dec. 18' },
  { service: 'Priority Mail Express', date: 'Saturday, Dec. 19' },
] as const;

export const SHIP_BY_ANSWER = 'Thursday, Dec. 17 is the USPS recommended send-by date for USPS Ground Advantage and for First-Class Mail for expected delivery before December 25 in the contiguous United States. Friday, Dec. 18 is the recommended send-by date for Priority Mail. Saturday, Dec. 19 is the recommended send-by date for Priority Mail Express. Actual delivery date may vary.';

/** A Christmas or holiday shipping deadline, not a postage price. */
export function shipByAsk(query: string): boolean {
  const text = query.toLowerCase();
  if (!/\busps\b/.test(text)) return false;
  if (/\b(?:price|prices|cost|costs|how much|postage|stamp|stamps|flat rate|zone|ounce|pound|surcharge)\b/.test(text)) return false;
  if (/\blast day to ship\b/.test(text) && /\bchristmas\b/.test(text)) return true;
  return /\bholiday shipping deadline\b/.test(text);
}
