import assert from 'node:assert/strict';
import { test } from 'node:test';
import { figuresIn } from '../shared/ground.ts';
import { readFileSync } from 'node:fs';
import { JAN_CHANGES, janApiFact, janChangesFor, janPageLines } from '../shared/jan2027.ts';

const ASKS: { q: string; ids: string[] }[] = [
  {
    q: 'Which of USPS, FedEx, UPS, and DHL change an average shipping rate around January 2027? Give the percent and the effective date for each.',
    ids: ['usps-rate', 'fedex-rate', 'ups-retail', 'ups-daily', 'ups-saver', 'dhl-rate'],
  },
  {
    q: 'For the USPS changes effective January 17, 2027, what is the domestic competitive average, the Connect Local increase, the international competitive average, and what happens to the price of stamps?',
    ids: ['usps-rate', 'usps-connect', 'usps-intl', 'usps-stamps'],
  },
  {
    q: 'What USPS fuel surcharge is effective January 17, 2027, what April percent does it replace, and does it apply to international products or USPS Connect Local?',
    ids: ['usps-fuel'],
  },
  {
    q: 'What FedEx package standard list rate average takes effect in January 2027, and what Additional Handling dimension minimum billable weight, Paper Document Fee, and Paper Air Waybill Fee take effect Jan. 18, 2027?',
    ids: ['fedex-rate', 'fedex-handling', 'fedex-paper-doc', 'fedex-airbill'],
  },
  {
    q: 'What are the UPS Retail, Daily, and Ground Saver average increases for 2027, and on what date does each take effect?',
    ids: ['ups-retail', 'ups-daily', 'ups-saver'],
  },
  {
    q: 'Which UPS changes take effect in January 2027 for Mail Innovations, the Ground Saver missing dimensions fee, ASDs, and GSDs, and what amount does the page state?',
    ids: ['ups-mail', 'ups-missing', 'ups-asd', 'ups-gsd'],
  },
  {
    q: 'What are the 2027 401(k) elective deferral and the age-50 and age-60-to-63 catch-up limits, old and new?',
    ids: ['irs-401k', 'irs-catch-50', 'irs-catch-60'],
  },
  {
    q: 'What does Notice 2026-66 say the 2027 IRA limit and the IRA age-50 catch-up do, and what is the 401(k) age-50 catch-up old and new?',
    ids: ['irs-ira', 'irs-ira-catch', 'irs-catch-50'],
  },
  {
    q: 'What are the 2027 HSA self-only and family contribution limits, and the HDHP self-only and family minimum deductibles and out-of-pocket maximums? Include a prior figure only when the page states one.',
    ids: ['hsa-self', 'hsa-family', 'hdhp-ded-self', 'hdhp-ded-family', 'hdhp-oop-self', 'hdhp-oop-family'],
  },
  {
    q: 'What is the DHL Express U.S. average rate change for January 1, 2027, and the old and new 9:00 AM, 10:30 AM, and 12:00 PM premium fees?',
    ids: ['dhl-rate', 'dhl-prem-9', 'dhl-prem-1030', 'dhl-prem-12'],
  },
  {
    q: 'What does DHL rename Oversize Piece, Non-Conveyable Piece, and Non-Conveyable Piece Irregular to in 2027, and what is the address correction fee old and new?',
    ids: ['dhl-rename-dim', 'dhl-rename-weight', 'dhl-rename-pack', 'dhl-address'],
  },
  {
    q: 'Compare the January 2027 average percent and date for FedEx package standard list rates, DHL Express U.S. account rates, and USPS domestic competitive packages.',
    ids: ['fedex-rate', 'dhl-rate', 'usps-rate'],
  },
  {
    q: 'What new FedEx dollar fees for a Paper Document and a Paper Air Waybill start on Jan. 18, 2027, and what is the Additional Handling dimension minimum billable weight old and new?',
    ids: ['fedex-paper-doc', 'fedex-airbill', 'fedex-handling'],
  },
  {
    q: 'How does the USPS Connect Local increase on January 17, 2027 differ from the domestic competitive average, and is Connect Local subject to the fuel surcharge?',
    ids: ['usps-connect', 'usps-rate', 'usps-fuel'],
  },
  {
    q: 'Which carrier 5.9 percent average is effective December 21, 2026 rather than in January 2027, and what are the January dates for the FedEx and DHL averages?',
    ids: ['ups-retail', 'ups-daily', 'ups-saver', 'fedex-rate', 'dhl-rate'],
  },
  {
    q: 'What is the 2027 401(k) elective deferral old and new, and the HSA self-only limit? State a prior HSA figure only if the page states one.',
    ids: ['irs-401k', 'hsa-self'],
  },
  {
    q: 'What are the UPS and FedEx Additional Handling minimum billable weights, old and new, and on what dates do they change in the 2027 notices?',
    ids: ['ups-handling', 'fedex-handling'],
  },
  {
    q: 'Does the Nov. 12, 2026 USPS notice state a Forever stamp price for 2027, and what does it say about the price of stamps and the domestic competitive average effective January 17, 2027?',
    ids: ['usps-stamps', 'usps-rate'],
  },
  {
    q: 'How does the DHL Elevated Risk charge change in 2027, and what happens to the fuel surcharge update cycle and the Gulf Coast table?',
    ids: ['dhl-elevated', 'dhl-fuel-cycle'],
  },
  {
    q: 'What are the 2027 SIMPLE retirement account limit, the higher SIMPLE limit for certain eligible employers, and the SIMPLE age-50 catch-up, old and new?',
    ids: ['irs-simple', 'irs-simple-higher', 'irs-simple-catch'],
  },
];

test('every January card figure is on its quote, and no Forever stamp dollar is stored', () => {
  const blob = JAN_CHANGES.map((change) => `${change.detail} ${change.prior ?? ''} ${change.next}`).join('\n');
  assert.equal(blob.includes('0.82'), false);
  assert.equal(blob.toLowerCase().includes('forever stamp price is $'), false);
  for (const change of JAN_CHANGES) {
    const missing = figuresIn(change.detail).filter((figure) => !change.quote.toLowerCase().includes(figure.toLowerCase()));
    assert.deepEqual(missing, [], change.id);
  }
});

test('twenty multi-part questions each return their gold parts', () => {
  assert.equal(ASKS.length, 20);
  for (const ask of ASKS) {
    const ids = janChangesFor(ask.q).map((change) => change.id);
    for (const id of ask.ids) assert.ok(ids.includes(id), `${ask.q} missing ${id}: ${ids.join(',')}`);
    const fact = janApiFact(ask.q);
    assert.ok(fact);
    assert.equal(fact.answer.includes('0.82'), false);
    if (ids.length === 1) {
      const card = JAN_CHANGES.find((change) => change.id === ids[0]);
      assert.equal(fact.changed_from, card?.prior ?? null);
      assert.equal(fact.effective_date, card?.effective);
    }
  }
});

test('an HSA card does not invent a prior figure, and the UPS average is not a January date', () => {
  const hsa = JAN_CHANGES.find((change) => change.id === 'hsa-self');
  assert.equal(hsa?.prior, null);
  assert.match(hsa?.detail ?? '', /does not state the prior-year figure/);
  const ups = janChangesFor(ASKS[4]!.q);
  assert.ok(ups.every((change) => change.effective === '2026-12-21'));
  assert.equal(janPageLines().length, JAN_CHANGES.length);
});

test('cite-proof questions each name a stored figure on their primary url', () => {
  const rows = JSON.parse(readFileSync(new URL('../bench/browser/h2h-cite-proof.json', import.meta.url), 'utf8')) as { id: string; question: string; figure: string; gold_url: string }[];
  assert.equal(rows.length, 20);
  for (const row of rows) {
    const hit = janChangesFor(row.question).find((change) => change.url === row.gold_url && change.quote.includes(row.figure) && change.detail.includes(row.figure));
    assert.ok(hit, row.id);
    assert.equal(hit.detail.includes(row.figure), true, row.id);
  }
});

test('a postage piece question is not a January card', () => {
  assert.equal(janChangesFor('What is the USPS Priority Mail Flat Rate Envelope price in January 2027?').length, 0);
});
