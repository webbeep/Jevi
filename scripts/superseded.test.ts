import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chainPageLines, chainQuote } from '../shared/superseded.ts';

const questions: readonly { q: string; hero: string }[] = [
  { q: 'What is the effective date of the DOT final rule on airline delay and cancellation cause categories?', hero: 'February 1, 2027' },
  { q: 'When do airlines have to begin reporting under the revised delay and cancellation cause categories?', hero: 'February 1, 2027' },
  { q: 'What is the effective date of the 2024 horse protection amendments to 9 CFR 11.1 through 11.18?', hero: 'December 31, 2027' },
  { q: 'When do the postponed horse protection rules in 9 CFR 11.1 through 11.18 take effect?', hero: 'December 31, 2027' },
  { q: 'What is the effective date of 9 CFR 11.19 in the horse protection amendments?', hero: 'June 7, 2024' },
  { q: 'What is the effective date of the AP1000 design certification renewal?', hero: 'withdrawn on December 4, 2026' },
  { q: 'Did the October 14, 2026 AP1000 design certification renewal direct final rule take effect?', hero: 'withdrawn on December 4, 2026' },
  { q: 'Did the October 5, 2026 revision of 10 CFR 30.71 Schedule B take effect?', hero: 'withdrawn as of December 4, 2026' },
  { q: 'What is the status of amendatory instructions 1, 2, and 5 from the October 5, 2026 materials-licensing direct final rule?', hero: 'withdrawn as of December 4, 2026' },
  { q: 'What is the effective date of the expanded Department of Energy contractor exemptions in 10 CFR 30.12, 40.11, and 70.11?', hero: 'December 21, 2026' },
  { q: 'What OMB control number is on the corrected CMS notice for rebate reduction requests under sections 11101 and 11102?', hero: '0938-1474' },
  { q: 'When does the comment period end on the corrected CMS notice for rebate reduction requests?', hero: 'December 14, 2026' },
  { q: 'When was SAE J2807 reaffirmed for the SAFE Vehicles Rule III tow-rating incorporation by reference?', hero: 'November 2024' },
  { q: 'May SAFE Vehicles Rule III credits earned in model year 2028 and beyond be traded?', hero: 'may not be traded' },
  { q: 'What is the effective date of 47 CFR 1.70007 after the submarine cable landing license correction?', hero: 'July 8, 2026' },
  { q: 'What is the effective date of 47 CFR 1.70023 and 1.70024?', hero: 'July 8, 2026' },
  { q: 'What is the correct FAA docket number for the Naples, Florida Class D and Class E airspace proposal?', hero: 'FAA-2026-13868' },
  { q: 'What is the correct airspace docket number for the Naples airspace proposal?', hero: '25-ASO-6' },
  { q: 'By what date must comments on the Naples Class D and Class E airspace proposal be received?', hero: 'January 19, 2027' },
  { q: 'What does the corrected Impact Aid heading say in place of Non-FY 2001 Recipients?', hero: 'Non-FY 2015 Recipients' },
  { q: 'Which regulation section does the automatic enrollment merger discussion cite after the December 8, 2026 correction?', hero: 'Sec. 1.410(b)-2(f)' },
  { q: 'Is the August 26, 2026 temporary order placing mitragynine pseudoindoxyl, MGM-15, and MGM-16 in Schedule I still in effect?', hero: 'withdrawn as of December 9, 2026' },
  { q: 'Above what concentration are 7-hydroxymitragynine and mitragynine pseudoindoxyl temporarily in Schedule I?', hero: 'greater than 1 mg per gram for a solid or greater than 1 mg per milliliter for a liquid' },
  { q: 'What mitragynine mass ratio places 7-hydroxymitragynine or mitragynine pseudoindoxyl in Schedule I under the December 9, 2026 temporary order?', hero: 'less than 100' },
  { q: 'Until what date is the December 9, 2026 temporary Schedule I order for 7-hydroxymitragynine and mitragynine pseudoindoxyl in effect?', hero: 'December 9, 2028' },
  { q: 'Until what date are MGM-15 and MGM-16 temporarily in Schedule I?', hero: 'August 26, 2028' },
  { q: 'What duty rate does the corrected Kerrville foreign-trade zone notice assign to the natural gas power plant?', hero: '2%' },
  { q: 'What annual fee does the corrected NRC fiscal year 2026 fee schedule set for category 7.C human-use licenses with 1 to 5 locations?', hero: '$23,300' },
  { q: 'What annual fee does the corrected NRC fiscal year 2026 fee schedule set for category 7.C human-use licenses with 6 to 20 locations?', hero: '$33,000' },
  { q: 'What is the corrected name of the chemical substance in 40 CFR 721.12151?', hero: 'Edge oxidized carbon matrix (generic)' },
];

test('thirty supersession questions use the figure in force', () => {
  assert.equal(questions.length, 30);
  const seen = new Set<string>();
  for (const item of questions) {
    assert.equal(seen.has(item.q), false, item.q);
    seen.add(item.q);
    const quote = chainQuote(item.q);
    assert.ok(quote, item.q);
    assert.equal(quote.hero, item.hero, item.q);
    assert.equal(quote.sentence.includes(quote.hero), true, item.q);
    assert.match(quote.sentence, /→/);
    assert.match(quote.sentence, /https:\/\/www\.federalregister\.gov\/documents\//);
    assert.match(quote.sentence, /Checked Dec 9, 2026\./);
  }
});

test('the page lists the same sentences, newest document first', () => {
  const lines = chainPageLines();
  assert.match(lines[0] ?? '', /withdrawn as of December 9, 2026/);
  assert.match(lines[1] ?? '', /greater than 1 mg per gram/);
  assert.match(lines[2] ?? '', /August 26, 2028/);
  assert.match(lines.at(-1) ?? '', /Edge oxidized carbon matrix/);
  const airline = lines.find((line) => line.startsWith('Airline delay'));
  assert.match(airline ?? '', /October 19, 2026 → October 15, 2026 delay, effective February 1, 2027/);
  assert.equal(lines.some((line) => line.includes('https://www.federalregister.gov/documents/2026/11/23/2026-23818/')), true);
  assert.equal(new Set(lines).size, lines.length);
});
