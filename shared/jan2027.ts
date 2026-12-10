/**
 * January 2027 changes read on December 10, 2026 from primary pages only.
 * A figure a primary page does not state is not stored. The Forever stamp price is one of those.
 */

import { checkedLabel } from './pricePage';

export const JAN_CHECKED = '2026-12-10';

export const USPS_NEWS = 'https://about.usps.com/newsroom/national-releases/2026/1112-usps-recommends-shipping-price-adjustments-for-2027.htm';
export const USPS_23595 = 'https://www.federalregister.gov/documents/2026/11/19/2026-23595/domestic-competitive-products-pricing-and-mailing-standards-changes';
export const USPS_24730 = 'https://www.federalregister.gov/documents/full_text/text/2026/12/07/2026-24730.txt';
export const FEDEX_RATES = 'https://www.fedex.com/en-us/shipping/rate-changes.html';
export const UPS_RATES = 'https://www.ups.com/us/en/support/shipping-support/shipping-costs-rates';
export const DHL_PRESS = 'https://www.dhl.com/us-en/home/press/press-archive/2026/dhl-express-announces-annual-price-adjustments-in-the-u-s.html';
export const DHL_FAQ = 'https://www.dhl.com/us-en/home/express/help-and-support/frequently-asked-questions/managing-your-account.html';
export const IRS_401K = 'https://www.irs.gov/newsroom/401k-limit-increases-to-25500-for-2027-ira-limit-remains-7500';
export const IRS_NOTICE = 'https://www.irs.gov/irb/2026-48_IRB';
export const IRS_HSA = 'https://www.irs.gov/irb/2026-25_IRB';

export type JanWho = 'USPS' | 'FedEx' | 'UPS' | 'DHL' | 'IRS';

export interface JanChange {
  id: string;
  who: JanWho;
  name: string;
  /** Prior figure, when the primary page states one. */
  prior: string | null;
  next: string;
  effective: string;
  effectiveLabel: string;
  url: string;
  tags: readonly string[];
  /** Sentence built only from the quote. */
  detail: string;
  /** Words copied from the primary page that contain every figure in detail. */
  quote: string;
}

const CHECKED = () => checkedLabel(JAN_CHECKED);

function row(change: Omit<JanChange, 'detail'> & { detail?: string }): JanChange {
  const changeText = change.prior ? `${change.prior} to ${change.next}` : change.next;
  const detail = change.detail ?? `${change.name}: ${changeText}. Effective ${change.effectiveLabel}. From ${change.url}. Checked ${CHECKED()}.`;
  return { ...change, detail };
}

export const JAN_CHANGES: readonly JanChange[] = [
  row({
    id: 'usps-rate',
    who: 'USPS',
    name: 'USPS domestic competitive packages',
    prior: null,
    next: '5.9 percent on average',
    effective: '2027-01-17',
    effectiveLabel: 'January 17, 2027',
    url: USPS_NEWS,
    tags: ['rate'],
    quote: 'The adjustments would raise domestic shipping services prices 5.9 percent on average for Priority Mail service, Priority Mail Express, USPS Ground Advantage and Parcel Select. The changes will take effect on January 17, 2027.',
  }),
  row({
    id: 'usps-connect',
    who: 'USPS',
    name: 'USPS Connect Local',
    prior: null,
    next: '6.0 percent',
    effective: '2027-01-17',
    effectiveLabel: 'January 17, 2027',
    url: USPS_23595,
    tags: ['connect'],
    quote: 'Effective Date: January 17, 2027. The prices for USPS Connect Local will increase 6.0 percent.',
  }),
  row({
    id: 'usps-intl',
    who: 'USPS',
    name: 'USPS international competitive packages',
    prior: null,
    next: '7.9 percent on average',
    effective: '2027-01-17',
    effectiveLabel: 'January 17, 2027',
    url: USPS_NEWS,
    tags: ['international'],
    quote: 'The adjustments will raise prices by an average of 7.9 percent for Priority Mail Express International, Priority Mail International, First-Class Package International Service, and International Priority Airmail. The changes will take effect on January 17, 2027.',
  }),
  row({
    id: 'usps-fuel',
    who: 'USPS',
    name: 'USPS fuel surcharge',
    prior: '8 percent',
    next: '11 percent',
    effective: '2027-01-17',
    effectiveLabel: 'January 17, 2027',
    url: USPS_NEWS,
    tags: ['fuel'],
    quote: 'The changes will take effect on January 17, 2027. The Postal Service will also convert the 8 percent transportation-related price change implemented in April of this year to a permanent 8 percent fuel surcharge, plus an additional 3 percent given the recent further elevation of fuel prices for a total of 11 percent. The surcharge, which will not impact international products at this time. Except for USPS Connect Local, Parcel Select pieces are subject to the Fuel Surcharge. In its initial phase, the Fuel Surcharge will be set at 11 percent. New for 2027, the Postal Service is introducing a permanent fuel surcharge, set at a flat 11 percent for all packages.',
    detail: `USPS fuel surcharge: the April 8 percent transportation-related price change becomes a permanent 11 percent fuel surcharge, 8 percent plus 3 percent. It will not impact international products at this time. USPS Connect Local is excepted. Effective January 17, 2027. From ${USPS_NEWS}. Also ${USPS_23595}. Also ${USPS_24730}. Checked ${CHECKED()}.`,
  }),
  row({
    id: 'usps-stamps',
    who: 'USPS',
    name: 'USPS stamps',
    prior: null,
    next: 'no change, and no Forever stamp price is stated',
    effective: '2027-01-17',
    effectiveLabel: 'January 17, 2027',
    url: USPS_NEWS,
    tags: ['stamps'],
    quote: 'Nov. 12, 2026. No changes are made to the price of stamps. The changes will take effect on January 17, 2027.',
    detail: `USPS stamps: no changes are made to the price of stamps. The Nov. 12, 2026 newsroom post does not state a Forever stamp price. Effective January 17, 2027. From ${USPS_NEWS}. Checked ${CHECKED()}.`,
  }),
  row({
    id: 'fedex-rate',
    who: 'FedEx',
    name: 'FedEx package standard list rates',
    prior: null,
    next: '5.9% on average',
    effective: '2027-01-04',
    effectiveLabel: 'Jan. 4, 2027',
    url: FEDEX_RATES,
    tags: ['rate'],
    quote: 'Effective Jan. 4, 2027. FedEx package standard list rates for U.S., U.S. export, and U.S. import services will increase an average of 5.9%.',
  }),
  row({
    id: 'fedex-handling',
    who: 'FedEx',
    name: 'FedEx Additional Handling dimension minimum billable weight',
    prior: '40 lbs.',
    next: '50 lbs.',
    effective: '2027-01-18',
    effectiveLabel: 'Jan. 18, 2027',
    url: FEDEX_RATES,
    tags: ['handling'],
    quote: 'Effective Jan. 18, 2027. The Additional Handling Surcharge – Dimension minimum billable weight will increase from 40 lbs. to 50 lbs.',
  }),
  row({
    id: 'fedex-paper-doc',
    who: 'FedEx',
    name: 'FedEx Paper Document Fee',
    prior: null,
    next: '$25 per shipment',
    effective: '2027-01-18',
    effectiveLabel: 'Jan. 18, 2027',
    url: FEDEX_RATES,
    tags: ['paper'],
    quote: 'Effective Jan. 18, 2027. A Paper Document Fee of $25 per shipment when any associated trade document is provided in a non-electronic format.',
  }),
  row({
    id: 'fedex-airbill',
    who: 'FedEx',
    name: 'FedEx Paper Air Waybill Fee',
    prior: null,
    next: '$5 per shipment',
    effective: '2027-01-18',
    effectiveLabel: 'Jan. 18, 2027',
    url: FEDEX_RATES,
    tags: ['paper'],
    quote: 'Effective Jan. 18, 2027. A Paper Air Waybill Fee of $5 per shipment will be applied to U.S. domestic and export FedEx shipments initiated with manual paper airbills.',
  }),
  row({
    id: 'ups-retail',
    who: 'UPS',
    name: 'UPS Retail rates',
    prior: null,
    next: '5.9% average net',
    effective: '2026-12-21',
    effectiveLabel: 'December 21, 2026',
    url: UPS_RATES,
    tags: ['rate', 'retail'],
    quote: 'Effective December 21, 2026: The Retail Rates for UPS Ground, UPS Air and International services will increase an average net 5.9%.',
  }),
  row({
    id: 'ups-daily',
    who: 'UPS',
    name: 'UPS Daily rates',
    prior: null,
    next: '5.9% average net',
    effective: '2026-12-21',
    effectiveLabel: 'December 21, 2026',
    url: UPS_RATES,
    tags: ['rate', 'daily'],
    quote: 'Effective December 21, 2026: The Daily Rates for UPS Ground, UPS Air and International services will increase an average net 5.9%.',
  }),
  row({
    id: 'ups-saver',
    who: 'UPS',
    name: 'UPS Ground Saver',
    prior: null,
    next: '5.9% average net',
    effective: '2026-12-21',
    effectiveLabel: 'December 21, 2026',
    url: UPS_RATES,
    tags: ['rate', 'ground-saver'],
    quote: 'Effective December 21, 2026, rates for all UPS Ground Saver services will increase an average net of 5.9%.',
  }),
  row({
    id: 'ups-handling',
    who: 'UPS',
    name: 'UPS Additional Handling minimum billable weight',
    prior: '40 lbs.',
    next: '50 lbs.',
    effective: '2026-12-21',
    effectiveLabel: 'December 21, 2026',
    url: UPS_RATES,
    tags: ['handling'],
    quote: 'Effective December 21, 2026: The minimum billable weight for Additional Handling packages will increase from 40 lbs. to 50 lbs.',
  }),
  row({
    id: 'ups-mail',
    who: 'UPS',
    name: 'UPS Mail Innovations',
    prior: null,
    next: 'an increase, and the page does not state the percent',
    effective: '2027-01-17',
    effectiveLabel: 'January 17, 2027',
    url: UPS_RATES,
    tags: ['mail'],
    quote: 'Effective January 17, 2027, rates for all UPS Mail Innovations services will increase.',
  }),
  row({
    id: 'ups-missing',
    who: 'UPS',
    name: 'UPS Ground Saver missing dimensions fee',
    prior: null,
    next: 'a fee, and the page does not state the amount',
    effective: '2027-01-18',
    effectiveLabel: 'January 18, 2027',
    url: UPS_RATES,
    tags: ['missing-dim'],
    quote: 'Effective January 18, 2027, UPS will apply a fee to each UPS Ground Saver package when the PLD does not contain the full dimensions (LxWxH).',
  }),
  row({
    id: 'ups-asd',
    who: 'UPS',
    name: 'UPS Air Shipping Documents',
    prior: null,
    next: '$5.00 per package',
    effective: '2027-01-04',
    effectiveLabel: 'January 4, 2027',
    url: UPS_RATES,
    tags: ['document'],
    quote: 'Effective January 4, 2027, ASDs are discontinued. Shipments tendered using an ASD will be subject to a surcharge of $5.00 per package.',
  }),
  row({
    id: 'ups-gsd',
    who: 'UPS',
    name: 'UPS Ground Shipping Documents',
    prior: null,
    next: '$10.00 per package',
    effective: '2027-01-04',
    effectiveLabel: 'January 4, 2027',
    url: UPS_RATES,
    tags: ['document'],
    quote: 'Effective January 4, 2027, UPS 3 Day Select and UPS Ground Shipping Documents (GSDs) are discontinued. UPS 3 Day Select and UPS Ground Shipments tendered using a GSD will be subject to a surcharge of $10.00 per package.',
  }),
  row({
    id: 'dhl-rate',
    who: 'DHL',
    name: 'DHL Express U.S. account rates',
    prior: null,
    next: '5.9% general average',
    effective: '2027-01-01',
    effectiveLabel: 'January 1, 2027',
    url: DHL_PRESS,
    tags: ['rate'],
    quote: 'Average rate increase of 5.9%, will be effective as of January 1, 2027. DHL Express announced a 5.9% general average shipment price adjustment for U.S. account holders that will take effect on January 1, 2027.',
  }),
  row({
    id: 'dhl-prem-9',
    who: 'DHL',
    name: 'DHL Express 9:00 AM premium',
    prior: '$25.20',
    next: '$28.00',
    effective: '2027-01-01',
    effectiveLabel: 'January 1, 2027',
    url: DHL_FAQ,
    tags: ['premium'],
    quote: 'The new standard rates will be effective as of Friday, January 1, 2027. 9.00 AM $25.20 $28.00.',
  }),
  row({
    id: 'dhl-prem-1030',
    who: 'DHL',
    name: 'DHL Express 10:30 AM premium',
    prior: '$12.60',
    next: '$15.00',
    effective: '2027-01-01',
    effectiveLabel: 'January 1, 2027',
    url: DHL_FAQ,
    tags: ['premium'],
    quote: 'The new standard rates will be effective as of Friday, January 1, 2027. 10.30 AM $12.60 $15.00.',
  }),
  row({
    id: 'dhl-prem-12',
    who: 'DHL',
    name: 'DHL Express 12:00 PM premium',
    prior: '$6.30',
    next: '$6.50',
    effective: '2027-01-01',
    effectiveLabel: 'January 1, 2027',
    url: DHL_FAQ,
    tags: ['premium'],
    quote: 'The new standard rates will be effective as of Friday, January 1, 2027. 12.00 PM $6.30 $6.50.',
  }),
  row({
    id: 'dhl-address',
    who: 'DHL',
    name: 'DHL Express address correction',
    prior: '$25.50',
    next: '$27.00 per shipment',
    effective: '2027-01-01',
    effectiveLabel: 'January 1, 2027',
    url: DHL_FAQ,
    tags: ['address'],
    quote: 'Rates for certain Optional Services, Surcharges and Customs Services will change, effective January 1, 2027. Address Correction: $25.50 to $27.00 per shipment.',
  }),
  row({
    id: 'dhl-rename-dim',
    who: 'DHL',
    name: 'DHL Oversize Piece',
    prior: 'Oversize Piece',
    next: 'Additional Handling – Dimension',
    effective: '2027-01-01',
    effectiveLabel: '2027',
    url: DHL_FAQ,
    tags: ['rename'],
    quote: 'There are 4 name changes in 2027: Oversize Piece will be renamed Additional Handling – Dimension.',
  }),
  row({
    id: 'dhl-rename-weight',
    who: 'DHL',
    name: 'DHL Non-Conveyable Piece',
    prior: 'Non-Conveyable Piece',
    next: 'Additional Handling – Weight',
    effective: '2027-01-01',
    effectiveLabel: '2027',
    url: DHL_FAQ,
    tags: ['rename'],
    quote: 'There are 4 name changes in 2027: Non-Conveyable Piece (NCP) will be renamed Additional Handling – Weight.',
  }),
  row({
    id: 'dhl-rename-pack',
    who: 'DHL',
    name: 'DHL Non-Conveyable Piece – Irregular',
    prior: 'Non-Conveyable Piece – Irregular',
    next: 'Additional Handling – Packaging',
    effective: '2027-01-01',
    effectiveLabel: '2027',
    url: DHL_FAQ,
    tags: ['rename'],
    quote: 'There are 4 name changes in 2027: Non-Conveyable Piece – Irregular will be renamed Additional Handling – Packaging.',
  }),
  row({
    id: 'dhl-elevated',
    who: 'DHL',
    name: 'DHL Elevated Risk charge',
    prior: '$30.00 flat rate per shipment',
    next: '$1.10 per export shipment or $2.35 per import shipment, or $1.10 per lb and $2.35 per kg, whichever is higher',
    effective: '2027-01-01',
    effectiveLabel: '2027',
    url: DHL_FAQ,
    tags: ['method'],
    quote: 'There is 1 charge methodology change in 2027. Elevated Risk: The charge will change from a $30.00 flat rate per shipment to a $1.10 per export shipment / $2.35 per import shipment or $1.10 per lbs and $2.35 per kg (the higher of).',
  }),
  row({
    id: 'dhl-fuel-cycle',
    who: 'DHL',
    name: 'DHL Express fuel surcharge cycle',
    prior: 'daily U.S. Gulf Coast table and a 20-day average',
    next: 'weekly U.S. Gulf Coast table and the weekly average price',
    effective: '2027-01-01',
    effectiveLabel: 'January 2027',
    url: DHL_FAQ,
    tags: ['method', 'fuel'],
    quote: 'Weekly Fuel Surcharge updates become the new DHL standard, effective January 2027. The weekly U.S. Gulf Coast (USGC) table replaces the daily USGC table as the reference source. The current 20-day average is replaced by the weekly average price published by the EIA.',
  }),
  row({
    id: 'irs-401k',
    who: 'IRS',
    name: '401(k) elective deferral',
    prior: '$24,500',
    next: '$25,500',
    effective: '2027-01-01',
    effectiveLabel: 'January 1, 2027',
    url: IRS_NOTICE,
    tags: ['401k'],
    quote: 'Effective January 1, 2027, the limitation on the annual benefit under a defined benefit plan under section 415(b)(1)(A) of the Code is increased from $290,000 to $300,000. The Code provides that various other amounts are to be adjusted at the same time and in the same manner as the limitation of section 415(b)(1)(A). The limitation under section 402(g)(1) on the exclusion for elective deferrals described in section 402(g)(3) is increased from $24,500 to $25,500.',
  }),
  row({
    id: 'irs-catch-50',
    who: 'IRS',
    name: '401(k) catch-up, age 50 and over',
    prior: '$8,000',
    next: '$8,500',
    effective: '2027-01-01',
    effectiveLabel: 'January 1, 2027',
    url: IRS_NOTICE,
    tags: ['401k', 'catchup'],
    quote: 'Effective January 1, 2027. The limitation under section 414(v)(2)(B)(i) for catch-up contributions to an applicable employer plan other than a plan described in section 401(k)(11) or section 408(p) that generally applies for individuals aged 50 or over is increased from $8,000 to $8,500.',
  }),
  row({
    id: 'irs-catch-60',
    who: 'IRS',
    name: '401(k) catch-up, ages 60 to 63',
    prior: '$11,250',
    next: '$11,750',
    effective: '2027-01-01',
    effectiveLabel: 'January 1, 2027',
    url: IRS_NOTICE,
    tags: ['401k', 'catchup'],
    quote: 'Effective January 1, 2027. The limitation under section 414(v)(2)(E)(i) for catch-up contributions that applies for individuals who attain age 60, 61, 62, or 63 in 2027 increases from $11,250 to $11,750.',
  }),
  row({
    id: 'irs-ira',
    who: 'IRS',
    name: 'IRA contribution limit',
    prior: '$7,500',
    next: '$7,500',
    effective: '2027-01-01',
    effectiveLabel: '2027',
    url: IRS_NOTICE,
    tags: ['ira'],
    quote: 'Notice 2026-66. The deductible amount under section 219(b)(5)(A) for a taxable year remains $7,500.',
    detail: `IRA contribution limit: remains $7,500. Notice 2026-66 does not state a different prior figure. From ${IRS_NOTICE}. Also ${IRS_401K}. Checked ${CHECKED()}.`,
  }),
  row({
    id: 'irs-ira-catch',
    who: 'IRS',
    name: 'IRA catch-up, age 50 and over',
    prior: '$1,100',
    next: '$1,100',
    effective: '2027-01-01',
    effectiveLabel: '2027',
    url: IRS_NOTICE,
    tags: ['ira', 'catchup'],
    quote: 'The deductible amount pursuant to section 219(b)(5)(B)(ii) for individuals who have attained age 50 before the close of the taxable year remains $1,100.',
    detail: `IRA catch-up, age 50 and over: remains $1,100. From ${IRS_NOTICE}. Also ${IRS_401K}. Checked ${CHECKED()}.`,
  }),
  row({
    id: 'irs-simple',
    who: 'IRS',
    name: 'SIMPLE retirement account',
    prior: '$17,000',
    next: '$17,500',
    effective: '2027-01-01',
    effectiveLabel: '2027',
    url: IRS_NOTICE,
    tags: ['simple'],
    quote: 'The amounts for 2027 are as follows. The limitation under section 408(p)(2)(E)(i)(III) that generally applies to salary reduction contributions under a SIMPLE retirement account is increased from $17,000 to $17,500.',
  }),
  row({
    id: 'irs-simple-higher',
    who: 'IRS',
    name: 'SIMPLE retirement account, certain eligible employers',
    prior: '$18,100',
    next: '$19,100',
    effective: '2027-01-01',
    effectiveLabel: '2027',
    url: IRS_NOTICE,
    tags: ['simple'],
    quote: 'The amounts for 2027 are as follows. The limitation under section 408(p)(2)(E)(i)(I) or (II) for employee elective deferrals for SIMPLE retirement accounts maintained by certain eligible employers is increased from $18,100 to $19,100.',
  }),
  row({
    id: 'irs-simple-catch',
    who: 'IRS',
    name: 'SIMPLE catch-up, age 50 and over',
    prior: '$4,000',
    next: '$4,000',
    effective: '2027-01-01',
    effectiveLabel: '2027',
    url: IRS_NOTICE,
    tags: ['simple', 'catchup'],
    quote: 'The amounts for 2027 are as follows. The limitation under section 414(v)(2)(B)(ii) for catch-up contributions to an applicable employer plan described in section 401(k)(11) or section 408(p) that generally applies for individuals aged 50 or over remains $4,000.',
    detail: `SIMPLE catch-up, age 50 and over: remains $4,000. From ${IRS_NOTICE}. Checked ${CHECKED()}.`,
  }),
  row({
    id: 'hsa-self',
    who: 'IRS',
    name: 'HSA self-only contribution limit',
    prior: null,
    next: '$4,500',
    effective: '2027-01-01',
    effectiveLabel: 'calendar year 2027',
    url: IRS_HSA,
    tags: ['hsa'],
    quote: 'Rev. Proc. 2026-24. For calendar year 2027, the annual limitation on deductions under section 223(b)(2)(A) for an individual with self-only coverage under a high deductible health plan is $4,500. This revenue procedure is effective for HSAs for calendar year 2027.',
    detail: `HSA self-only contribution limit: $4,500 for calendar year 2027. Rev. Proc. 2026-24 does not state the prior-year figure. From ${IRS_HSA}. Checked ${CHECKED()}.`,
  }),
  row({
    id: 'hsa-family',
    who: 'IRS',
    name: 'HSA family contribution limit',
    prior: null,
    next: '$9,000',
    effective: '2027-01-01',
    effectiveLabel: 'calendar year 2027',
    url: IRS_HSA,
    tags: ['hsa'],
    quote: 'Rev. Proc. 2026-24. For calendar year 2027, the annual limitation on deductions under section 223(b)(2)(B) for an individual with family coverage under a high deductible health plan is $9,000.',
    detail: `HSA family contribution limit: $9,000 for calendar year 2027. Rev. Proc. 2026-24 does not state the prior-year figure. From ${IRS_HSA}. Checked ${CHECKED()}.`,
  }),
  row({
    id: 'hdhp-ded-self',
    who: 'IRS',
    name: 'HDHP minimum deductible, self-only',
    prior: null,
    next: '$1,750',
    effective: '2027-01-01',
    effectiveLabel: 'calendar year 2027',
    url: IRS_HSA,
    tags: ['hdhp'],
    quote: 'Rev. Proc. 2026-24. For calendar year 2027, a high deductible health plan is defined as a health plan with an annual deductible that is not less than $1,750 for self-only coverage or $3,500 for family coverage.',
    detail: `HDHP minimum deductible, self-only: $1,750 for calendar year 2027. Rev. Proc. 2026-24 does not state the prior-year figure. From ${IRS_HSA}. Checked ${CHECKED()}.`,
  }),
  row({
    id: 'hdhp-ded-family',
    who: 'IRS',
    name: 'HDHP minimum deductible, family',
    prior: null,
    next: '$3,500',
    effective: '2027-01-01',
    effectiveLabel: 'calendar year 2027',
    url: IRS_HSA,
    tags: ['hdhp'],
    quote: 'Rev. Proc. 2026-24. For calendar year 2027, a high deductible health plan is defined as a health plan with an annual deductible that is not less than $1,750 for self-only coverage or $3,500 for family coverage.',
    detail: `HDHP minimum deductible, family: $3,500 for calendar year 2027. Rev. Proc. 2026-24 does not state the prior-year figure. From ${IRS_HSA}. Checked ${CHECKED()}.`,
  }),
  row({
    id: 'hdhp-oop-self',
    who: 'IRS',
    name: 'HDHP out-of-pocket maximum, self-only',
    prior: null,
    next: '$8,700',
    effective: '2027-01-01',
    effectiveLabel: 'calendar year 2027',
    url: IRS_HSA,
    tags: ['hdhp'],
    quote: 'Rev. Proc. 2026-24. For calendar year 2027, the annual out-of-pocket expenses do not exceed $8,700 for self-only coverage or $17,400 for family coverage.',
    detail: `HDHP out-of-pocket maximum, self-only: $8,700 for calendar year 2027. Rev. Proc. 2026-24 does not state the prior-year figure. From ${IRS_HSA}. Checked ${CHECKED()}.`,
  }),
  row({
    id: 'hdhp-oop-family',
    who: 'IRS',
    name: 'HDHP out-of-pocket maximum, family',
    prior: null,
    next: '$17,400',
    effective: '2027-01-01',
    effectiveLabel: 'calendar year 2027',
    url: IRS_HSA,
    tags: ['hdhp'],
    quote: 'Rev. Proc. 2026-24. For calendar year 2027, the annual out-of-pocket expenses do not exceed $8,700 for self-only coverage or $17,400 for family coverage.',
    detail: `HDHP out-of-pocket maximum, family: $17,400 for calendar year 2027. Rev. Proc. 2026-24 does not state the prior-year figure. From ${IRS_HSA}. Checked ${CHECKED()}.`,
  }),
];

const TAG_TESTS: readonly [RegExp, string][] = [
  [/forever stamp|price of stamps|stamp price/, 'stamps'],
  [/connect local/, 'connect'],
  [/fuel|surcharge/, 'fuel'],
  [/international/, 'international'],
  [/premium|9:00|10:30|12:00/, 'premium'],
  [/address correction/, 'address'],
  [/renam|oversize|non-conveyable|non conveyable/, 'rename'],
  [/elevated risk|20-day|weekly average|gulf coast/, 'method'],
  [/additional handling|billable weight/, 'handling'],
  [/paper document|air waybill|airbill/, 'paper'],
  [/mail innovations/, 'mail'],
  [/missing dimension|\bpld\b/, 'missing-dim'],
  [/air shipping document|\basds?\b|ground shipping document|\bgsds?\b/, 'document'],
  [/401\(k\)|401k|elective deferral/, '401k'],
  [/catch-?up/, 'catchup'],
  [/\bira\b/, 'ira'],
  [/\bhsa\b|health savings/, 'hsa'],
  [/high deductible|\bhdhp\b|out-of-pocket|out of pocket/, 'hdhp'],
  [/\bsimple\b/, 'simple'],
  [/average|\bpercent\b|5\.9|7\.9|6\.0/, 'rate'],
  [/\bretail\b/, 'retail'],
  [/\bdaily\b/, 'daily'],
];

function whosNamed(text: string): JanWho[] {
  const named: JanWho[] = [];
  if (/\busps\b|postal service|priority mail|ground advantage|parcel select|connect local|forever stamp|price of stamps/.test(text)) named.push('USPS');
  if (/\bfedex\b/.test(text)) named.push('FedEx');
  if (/\bups\b/.test(text)) named.push('UPS');
  if (/\bdhl\b/.test(text)) named.push('DHL');
  if (/\birs\b|401\(k\)|401k|\bira\b|\bhsa\b|health savings|catch-?up|simple retirement|\bhdhp\b|high deductible|out-of-pocket|out of pocket/.test(text)) named.push('IRS');
  if (/which carrier/.test(text)) return [...new Set<JanWho>([...named, 'USPS', 'FedEx', 'UPS', 'DHL'])];
  return named;
}

/** Cards whose who and topic the question names. A piece-price question stays on the postage list. */
export function janChangesFor(query: string): JanChange[] {
  const text = query.toLowerCase();
  if (/\b(?:flat rate|\bbox\b|\bzone\b|postcard|metered|ounce)\b/.test(text) && !/average|percent|connect local|fuel|surcharge/.test(text)) return [];
  const named = whosNamed(text);
  if (!named.length) return [];
  if (!/2027|january|december/.test(text) && !named.includes('IRS')) return [];
  let cards = JAN_CHANGES.filter((change) => named.includes(change.who));
  const tags = TAG_TESTS.filter(([pattern]) => pattern.test(text)).map(([, tag]) => tag);
  if (tags.length) {
    const narrowed = cards.filter((change) => change.tags.some((tag) => tags.includes(tag)));
    if (narrowed.length) cards = narrowed;
  }
  if (/\bretail\b/.test(text) && !/\bdaily\b/.test(text) && !/ground saver/.test(text)) {
    const retail = cards.filter((change) => change.who !== 'UPS' || change.tags.includes('retail') || !change.tags.includes('rate'));
    if (retail.length) cards = retail;
  }
  return [...cards];
}

export function jan2027Ask(query: string): boolean {
  return janChangesFor(query).length > 0;
}

export interface JanQuote {
  id: string;
  hero: string;
  plan: string;
  sentence: string;
  url: string;
  snapshot: string;
  changedFrom: string | null;
  effective: string;
  cards: JanChange[];
}

export function jan2027Quote(query: string): JanQuote {
  const cards = janChangesFor(query);
  const sentence = cards.map((change) => change.detail).join(' ');
  const snapshot = cards.map((change) => change.quote).join('\n');
  const one = cards.length === 1 ? cards[0] : undefined;
  const sharedDate = cards.every((change) => change.effective === cards[0]?.effective) ? cards[0]?.effective ?? '' : '';
  return {
    id: cards.map((change) => change.id).join('+') || 'none',
    hero: one?.next ?? '',
    plan: cards.map((change) => change.name).join('; '),
    sentence,
    url: cards[0]?.url ?? USPS_NEWS,
    snapshot,
    changedFrom: one?.prior ?? null,
    effective: one?.effective ?? sharedDate,
    cards,
  };
}

export interface JanApiFact {
  answer: string;
  source_url: string;
  changed_from: string | null;
  effective_date: string | null;
}

/** One stored fact, or several when the question names more than one. */
export function janApiFact(query: string): JanApiFact | undefined {
  const quote = jan2027Quote(query);
  if (!quote.cards.length) return undefined;
  const one = quote.cards.length === 1;
  return {
    answer: quote.sentence,
    source_url: quote.url,
    changed_from: one ? quote.changedFrom : null,
    effective_date: quote.effective || null,
  };
}

export function janPageLines(): string[] {
  return JAN_CHANGES.map((change) => change.detail);
}

export const JAN_PAGE_LEAD = 'January 2027 changes read from the primary page on each card. The date is the date that page states. A prior figure is shown only when that page states it.';
