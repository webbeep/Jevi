/**
 * Figures and dates re-read on December 9, 2026 from Federal Register documents
 * that correct, delay, withdraw, or replace a rule.
 * A sentence states the value in force and the chain from the earlier document.
 */

import { checkedLabel } from './pricePage';

export const CHAIN_CHECKED = '2026-12-09';

interface ChainTest {
  test: RegExp;
  hero: string;
}

interface ChainRow {
  id: string;
  name: string;
  published: string;
  url: string;
  /** Set when this document amends or corrects a CFR part or section. */
  ecfr?: string;
  sentence: string;
  tests: readonly ChainTest[];
}

export interface ChainQuote {
  id: string;
  name: string;
  hero: string;
  plan: string;
  sentence: string;
  url: string;
  ecfr?: string;
}

const AIRLINE = 'https://www.federalregister.gov/documents/2026/10/15/2026-21058/cause-of-airline-delay-and-cancellation-categories-under-section-511b-of-the-faa-reauthorization-act';
const HORSE = 'https://www.federalregister.gov/documents/2026/11/23/2026-23818/horse-protection-amendments-extension-of-postponement-of-regulations';
const AP1000 = 'https://www.federalregister.gov/documents/2026/12/04/2026-24698/ap1000-design-certification-renewal-withdrawal';
const MATERIALS = 'https://www.federalregister.gov/documents/2026/12/04/2026-24612/exemptions-from-materials-licensing';
const IMPACT = 'https://www.federalregister.gov/documents/2026/12/08/2026-24891/impact-aid-programs-corrections';
const ENROLL = 'https://www.federalregister.gov/documents/2026/12/08/C1-2026-23530/automatic-enrollment-requirements-under-section-414a';
const CMS = 'https://www.federalregister.gov/documents/2026/11/20/2026-23628/agency-information-collection-activities-submission-for-omb-review-comment-request-correction';
const SAFE = 'https://www.federalregister.gov/documents/2026/11/30/2026-24227/the-safer-affordable-fuel-efficient-safe-vehicles-rule-iii-for-model-years-2022-to-2031-passenger';
const CABLE = 'https://www.federalregister.gov/documents/2026/11/16/2026-23255/review-of-submarine-cable-landing-license-rules-and-procedures-to-assess-evolving-national-security';
const NAPLES = 'https://www.federalregister.gov/documents/2026/12/02/2026-24436/amendment-of-class-d-and-class-e-airspace-naples-fl';
const DEA_OUT = 'https://www.federalregister.gov/documents/2026/12/09/2026-24916/withdrawal-of-temporary-placement-of-mitragynine-pseudoindoxyl-in-schedule-i';
const DEA_OH = 'https://www.federalregister.gov/documents/2026/12/09/2026-24914/schedules-of-controlled-substances-temporary-placement-of-7-hydroxymitragynine-and-mitragynine';
const DEA_MGM = 'https://www.federalregister.gov/documents/2026/12/09/2026-24915/schedules-of-controlled-substances-temporary-placement-of-mgm-15-and-mgm-16-in-schedule-i';
const FTZ = 'https://www.federalregister.gov/documents/2026/11/05/2026-22635/foreign-trade-zone-ftz-155-notification-of-proposed-production-activity-kerrville-public-utility';
const NRC = 'https://www.federalregister.gov/documents/2026/10/19/C1-2026-12067/fee-schedules-fee-recovery-for-fiscal-year-2026';
const SNUR = 'https://www.federalregister.gov/documents/2026/10/15/2026-21052/significant-new-use-rules-on-certain-chemical-substances-24-55e-correction';

function sentence(name: string, body: string, url: string): string {
  return `${name}: ${body} ${url} Checked ${checkedLabel(CHAIN_CHECKED)}.`;
}

/** The Federal Register link stays inline. An amending document also cites eCFR. */
function linked(row: ChainRow): string {
  if (!row.ecfr) return row.sentence;
  const mark = ` ${row.url} Checked`;
  return row.sentence.replace(mark, ` ${row.url} ${row.ecfr} Checked`);
}

const ROWS: readonly ChainRow[] = [
  {
    id: 'dea-withdrawal',
    name: 'Mitragynine pseudoindoxyl temporary placement',
    published: '2026-12-09',
    url: DEA_OUT,
    sentence: sentence(
      'Mitragynine pseudoindoxyl temporary placement',
      'withdrawn as of December 9, 2026. August 26, 2026 temporary order, 91 FR 54948, placing mitragynine pseudoindoxyl, MGM-15, and MGM-16 in Schedule I → December 9, 2026 withdrawal.',
      DEA_OUT,
    ),
    tests: [
      { test: /August 26 temporary Schedule I order/i, hero: 'withdrawn as of December 9, 2026' },
      { test: /August 26, 2026 temporary order/i, hero: 'withdrawn as of December 9, 2026' },
    ],
  },
  {
    id: 'dea-hydroxy',
    name: '7-hydroxymitragynine and mitragynine pseudoindoxyl',
    published: '2026-12-09',
    url: DEA_OH,
    ecfr: 'https://www.ecfr.gov/current/title-21/part-1308',
    sentence: sentence(
      '7-hydroxymitragynine and mitragynine pseudoindoxyl',
      'in Schedule I above greater than 1 mg per gram for a solid or greater than 1 mg per milliliter for a liquid, or when the mass of mitragynine divided by that mass is less than 100. The temporary order is effective December 9, 2026 until December 9, 2028. August 26, 2026 temporary order, 91 FR 54948 → December 9, 2026 order.',
      DEA_OH,
    ),
    tests: [
      { test: /ratio of mitragynine/i, hero: 'less than 100' },
      { test: /mitragynine mass ratio/i, hero: 'less than 100' },
      { test: /concentration puts 7-hydroxymitragynine/i, hero: 'greater than 1 mg per gram for a solid or greater than 1 mg per milliliter for a liquid' },
      { test: /concentration are 7-hydroxymitragynine/i, hero: 'greater than 1 mg per gram for a solid or greater than 1 mg per milliliter for a liquid' },
      { test: /temporary order for 7-hydroxymitragynine stay/i, hero: 'December 9, 2028' },
      { test: /December 9, 2026 temporary Schedule I order for 7-hydroxymitragynine/i, hero: 'December 9, 2028' },
    ],
  },
  {
    id: 'dea-mgm',
    name: 'MGM-15 and MGM-16',
    published: '2026-12-09',
    url: DEA_MGM,
    ecfr: 'https://www.ecfr.gov/current/title-21/part-1308',
    sentence: sentence(
      'MGM-15 and MGM-16',
      'temporarily in Schedule I until August 26, 2028. The placement was effective August 26, 2026. August 26, 2026 combined temporary order, 91 FR 54948 → December 9, 2026 order continuing MGM-15 and MGM-16 until August 26, 2028.',
      DEA_MGM,
    ),
    tests: [
      { test: /temporary Schedule I control of MGM-15/i, hero: 'August 26, 2028' },
      { test: /MGM-15 and MGM-16 temporarily in Schedule I/i, hero: 'August 26, 2028' },
    ],
  },
  {
    id: 'impact-aid',
    name: 'Impact Aid programs',
    published: '2026-12-08',
    url: IMPACT,
    ecfr: 'https://www.ecfr.gov/current/title-34/part-222',
    sentence: sentence(
      'Impact Aid programs',
      'the corrected heading is Non-FY 2015 Recipients. October 8, 2026 final rule, 91 FR 64268, heading Non-FY 2001 Recipients → December 8, 2026 correction, heading Non-FY 2015 Recipients.',
      IMPACT,
    ),
    tests: [
      { test: /Impact Aid recipient heading/i, hero: 'Non-FY 2015 Recipients' },
      { test: /Impact Aid heading/i, hero: 'Non-FY 2015 Recipients' },
    ],
  },
  {
    id: 'auto-enroll',
    name: 'Automatic enrollment under section 414A',
    published: '2026-12-08',
    url: ENROLL,
    ecfr: 'https://www.ecfr.gov/current/title-26/part-1/section-1.410(b)-2',
    sentence: sentence(
      'Automatic enrollment under section 414A',
      'the merger discussion cites Sec. 1.410(b)-2(f). November 18, 2026 rule document 2026-23530 printed Sec. 1.410(2)-2(f) → December 8, 2026 correction, Sec. 1.410(b)-2(f).',
      ENROLL,
    ),
    tests: [{ test: /automatic enrollment merger/i, hero: 'Sec. 1.410(b)-2(f)' }],
  },
  {
    id: 'ap1000',
    name: 'AP1000 design certification renewal',
    published: '2026-12-04',
    url: AP1000,
    sentence: sentence(
      'AP1000 design certification renewal',
      'withdrawn on December 4, 2026, and not in effect. October 14, 2026 direct final rule, 91 FR 65091, effective date December 28, 2026 → December 4, 2026 withdrawal.',
      AP1000,
    ),
    tests: [
      { test: /AP1000 renewal/i, hero: 'withdrawn on December 4, 2026' },
      { test: /AP1000 design certification renewal/i, hero: 'withdrawn on December 4, 2026' },
    ],
  },
  {
    id: 'materials',
    name: 'Materials licensing exemptions',
    published: '2026-12-04',
    url: MATERIALS,
    ecfr: 'https://www.ecfr.gov/current/title-10/part-30',
    sentence: sentence(
      'Materials licensing exemptions',
      'amendatory instructions 1, 2, and 5, including the Schedule B revision in 10 CFR 30.71, are withdrawn as of December 4, 2026. The Department of Energy contractor exemptions in 10 CFR 30.12, 40.11, and 70.11 are effective December 21, 2026. October 5, 2026 direct final rule, 91 FR 63133, effective December 21, 2026 for the whole rule → December 4, 2026 partial withdrawal of instructions 1, 2, and 5, with the contractor exemptions confirmed for December 21, 2026.',
      MATERIALS,
    ),
    tests: [
      { test: /Schedule B|amendatory instructions 1, 2, and 5/i, hero: 'withdrawn as of December 4, 2026' },
      { test: /DOE contractor exemptions/i, hero: 'December 21, 2026' },
      { test: /Department of Energy contractor exemptions/i, hero: 'December 21, 2026' },
    ],
  },
  {
    id: 'naples',
    name: 'Naples Class D and Class E airspace proposal',
    published: '2026-12-02',
    url: NAPLES,
    sentence: sentence(
      'Naples Class D and Class E airspace proposal',
      'FAA docket FAA-2026-13868, airspace docket 25-ASO-6, and comments due January 19, 2027. November 18, 2026 notice, 91 FR 74131, FAA-2026-13869 and 26-ASO-18 → December 2, 2026 correction, FAA-2026-13868 and 25-ASO-6, comments due January 19, 2027.',
      NAPLES,
    ),
    tests: [
      { test: /FAA docket does the corrected Naples/i, hero: 'FAA-2026-13868' },
      { test: /FAA docket number for the Naples/i, hero: 'FAA-2026-13868' },
      { test: /airspace docket does the corrected Naples/i, hero: '25-ASO-6' },
      { test: /airspace docket number for the Naples/i, hero: '25-ASO-6' },
      { test: /comments due on the corrected Naples/i, hero: 'January 19, 2027' },
      { test: /comments on the Naples/i, hero: 'January 19, 2027' },
    ],
  },
  {
    id: 'safe',
    name: 'SAFE Vehicles Rule III',
    published: '2026-11-30',
    url: SAFE,
    ecfr: 'https://www.ecfr.gov/current/title-49/part-523/section-523.11',
    sentence: sentence(
      'SAFE Vehicles Rule III',
      'SAE J2807 was reaffirmed November 2024. Credits earned in model year 2028 and beyond may be transferred and may not be traded. The final rule stays effective November 30, 2026. September 30, 2026 final rule, reaffirmed February 2024 and credits that "may be transferred or traded" → November 30, 2026 correction, reaffirmed November 2024, and credits that may not be traded.',
      SAFE,
    ),
    tests: [
      { test: /SAE J2807/i, hero: 'November 2024' },
      { test: /SAFE Vehicles credits allowed/i, hero: 'may not be traded' },
      { test: /SAFE Vehicles Rule III credits/i, hero: 'may not be traded' },
    ],
  },
  {
    id: 'horse',
    name: 'Horse protection amendments',
    published: '2026-11-23',
    url: HORSE,
    ecfr: 'https://www.ecfr.gov/current/title-9/part-11',
    sentence: sentence(
      'Horse protection amendments',
      '9 CFR 11.1 through 11.18 are further delayed until December 31, 2027. 9 CFR 11.19 took effect on June 7, 2024. May 8, 2024 final rule, 89 FR 39194, effective February 1, 2025 for sections 11.1 through 11.18 → April 2, 2025, 90 FR 8253 → February 1, 2026, 90 FR 13273 → December 31, 2026, 91 FR 3633 → November 23, 2026 extension, effective December 31, 2027.',
      HORSE,
    ),
    tests: [
      { test: /horse protection section 11\.19/i, hero: 'June 7, 2024' },
      { test: /9 CFR 11\.19/i, hero: 'June 7, 2024' },
      { test: /horse protection sections 11\.1 to 11\.18/i, hero: 'December 31, 2027' },
      { test: /9 CFR 11\.1 through 11\.18/i, hero: 'December 31, 2027' },
    ],
  },
  {
    id: 'cms',
    name: 'CMS rebate reduction requests',
    published: '2026-11-20',
    url: CMS,
    sentence: sentence(
      'CMS rebate reduction requests',
      'OMB control number 0938-1474. The comment period ends December 14, 2026. November 13, 2026 notice, 91 FR 73250, control number 0938-1471 → November 20, 2026 correction, control number 0938-1474.',
      CMS,
    ),
    tests: [
      { test: /OMB number is on the corrected rebate/i, hero: '0938-1474' },
      { test: /OMB control number/i, hero: '0938-1474' },
      { test: /comments close on the corrected rebate/i, hero: 'December 14, 2026' },
      { test: /comment period end on the corrected CMS notice/i, hero: 'December 14, 2026' },
    ],
  },
  {
    id: 'cable',
    name: 'Submarine cable landing license sections',
    published: '2026-11-16',
    url: CABLE,
    ecfr: 'https://www.ecfr.gov/current/title-47/part-1',
    sentence: sentence(
      'Submarine cable landing license sections',
      '47 CFR 1.70007, 1.70017, 1.70023, and 1.70024 are effective July 8, 2026. October 27, 2025 rules, 90 FR 48648, with the July 8, 2026 notice, 91 FR 42137, leaving instructions 13, 17, and 19 unchanged → November 16, 2026 correction, applicable date July 8, 2026.',
      CABLE,
    ),
    tests: [{ test: /1\.70007|1\.70023/i, hero: 'July 8, 2026' }],
  },
  {
    id: 'ftz',
    name: 'Kerrville foreign-trade zone power plant',
    published: '2026-11-05',
    url: FTZ,
    sentence: sentence(
      'Kerrville foreign-trade zone power plant',
      'duty rate 2%. October 28, 2026 notice, 91 FR 67815, with no duty rate in the finished-product sentence → November 5, 2026 correction, duty rate 2%.',
      FTZ,
    ),
    tests: [
      { test: /corrected Kerrville power plant/i, hero: '2%' },
      { test: /Kerrville foreign-trade zone/i, hero: '2%' },
    ],
  },
  {
    id: 'nrc-fee',
    name: 'NRC fiscal year 2026 annual fee',
    published: '2026-10-19',
    url: NRC,
    ecfr: 'https://www.ecfr.gov/current/title-10/part-171/section-171.16',
    sentence: sentence(
      'NRC fiscal year 2026 annual fee',
      'category 7.C human-use licenses are $23,300 for 1 to 5 locations and $33,000 for 6 to 20 locations. June 16, 2026 fee schedule, rule document 2026-12067 → October 19, 2026 correction, $23,300 and $33,000.',
      NRC,
    ),
    tests: [
      { test: /category 7\.C license at one location/i, hero: '$23,300' },
      { test: /1 to 5 locations/i, hero: '$23,300' },
      { test: /category 7\.C license at ten locations/i, hero: '$33,000' },
      { test: /6 to 20 locations/i, hero: '$33,000' },
    ],
  },
  {
    id: 'airline',
    name: 'Airline delay and cancellation cause categories',
    published: '2026-10-15',
    url: AIRLINE,
    ecfr: 'https://www.ecfr.gov/current/title-14/part-234',
    sentence: sentence(
      'Airline delay and cancellation cause categories',
      'effective February 1, 2027. September 3, 2026 final rule, 91 FR 56588, effective October 19, 2026 → October 15, 2026 delay, effective February 1, 2027.',
      AIRLINE,
    ),
    tests: [
      { test: /delayed DOT cause-of-delay/i, hero: 'February 1, 2027' },
      { test: /revised delay cause categories/i, hero: 'February 1, 2027' },
      { test: /airline delay and cancellation cause categories/i, hero: 'February 1, 2027' },
      { test: /revised delay and cancellation cause categories/i, hero: 'February 1, 2027' },
    ],
  },
  {
    id: 'snur',
    name: 'Significant new use rule 40 CFR 721.12151',
    published: '2026-10-15',
    url: SNUR,
    ecfr: 'https://www.ecfr.gov/current/title-40/part-721/section-721.12151',
    sentence: sentence(
      'Significant new use rule 40 CFR 721.12151',
      'Edge oxidized carbon matrix (generic). The correction is effective October 26, 2026. August 26, 2026 final rule, 91 FR 54992 → October 15, 2026 correction, Edge oxidized carbon matrix (generic).',
      SNUR,
    ),
    tests: [{ test: /721\.12151/i, hero: 'Edge oxidized carbon matrix (generic)' }],
  },
];

/** The in-force figure for this question, with the chain in the sentence. */
export function chainQuote(query: string): ChainQuote | undefined {
  for (const row of ROWS) {
    for (const item of row.tests) {
      if (!item.test.test(query)) continue;
      return {
        id: row.id,
        name: row.name,
        hero: item.hero,
        plan: 'In force',
        sentence: linked(row),
        url: row.url,
        ecfr: row.ecfr,
      };
    }
  }
  return undefined;
}

export function chainAsk(query: string): boolean {
  return chainQuote(query) !== undefined;
}

/** Newest superseding document first. The same sentences as the answer path. */
export function chainPageLines(): string[] {
  return ROWS.map((row) => linked(row));
}

/** One question per superseded document. */
export function chainAskedPages(): { slug: string; question: string; answer: string; url: string }[] {
  return ROWS.map((row) => ({
    slug: `rule-${row.id}`,
    question: `What is in force for ${row.name}?`,
    answer: linked(row),
    url: row.url,
  }));
}
