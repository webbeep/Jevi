import { checkedLabel, moneyText } from '../shared/pricePage';
import { priceShift, type PriceChange } from '../shared/priceChange';

interface Proof {
  product: string;
  plan: string;
  basis: 'monthly' | 'yearly';
  unit: 'month' | 'year';
  detected: string;
  vendorUrl: string;
  archiveUrl: string;
  archiveDay: string;
  oldText: string;
  newText: string;
}

/**
 * Short extracts read on 2026-12-07.
 * oldText is from the unwrapped Wayback snapshot. newText is from the vendor host.
 * A row is kept only when those two extracts name different amounts for the same plan.
 */
const PROOFS: Proof[] = [
  {
    product: 'LearnWorlds',
    plan: 'Starter',
    basis: 'monthly',
    unit: 'month',
    detected: '2026-12-07',
    vendorUrl: 'https://www.learnworlds.com/pricing/',
    archiveUrl: 'https://web.archive.org/web/20261009230946/https://www.learnworlds.com/pricing/',
    archiveDay: '2026-10-09',
    oldText: 'STARTER 24 /month, billed annually 5 per paid enrollment 29 /month',
    newText: 'STARTER 44 /month, billed annually 5 per course enrollment 49 /month',
  },
  {
    product: 'LearnWorlds',
    plan: 'Starter',
    basis: 'yearly',
    unit: 'month',
    detected: '2026-12-07',
    vendorUrl: 'https://www.learnworlds.com/pricing/',
    archiveUrl: 'https://web.archive.org/web/20261009230946/https://www.learnworlds.com/pricing/',
    archiveDay: '2026-10-09',
    oldText: 'STARTER 24 /month, billed annually 5 per paid enrollment 29 /month',
    newText: 'STARTER 44 /month, billed annually 5 per course enrollment 49 /month',
  },
  {
    product: 'Instantly',
    plan: 'Hypergrowth',
    basis: 'monthly',
    unit: 'month',
    detected: '2026-12-07',
    vendorUrl: 'https://instantly.ai/pricing',
    archiveUrl: 'https://web.archive.org/web/20261009044837/https://instantly.ai/pricing',
    archiveDay: '2026-10-09',
    oldText: 'Hypergrowth $97 /monthly',
    newText: 'Hypergrowth $107 /monthly',
  },
  {
    product: 'Surfer',
    plan: 'Standard',
    basis: 'yearly',
    unit: 'month',
    detected: '2026-12-07',
    vendorUrl: 'https://surfer.ai/pricing/',
    archiveUrl: 'https://web.archive.org/web/20261009154810/https://surferseo.com/pricing/',
    archiveDay: '2026-10-09',
    oldText: 'Standard 99 USD per month Billed yearly',
    newText: 'Standard Regular price $119 /mo 99 USD per month first year Billed yearly',
  },
  {
    product: 'Surfer',
    plan: 'Pro',
    basis: 'yearly',
    unit: 'month',
    detected: '2026-12-07',
    vendorUrl: 'https://surfer.ai/pricing/',
    archiveUrl: 'https://web.archive.org/web/20261009154810/https://surferseo.com/pricing/',
    archiveDay: '2026-10-09',
    oldText: 'Pro 182 USD per month Billed yearly',
    newText: 'Pro Regular price $219 /mo 182 USD per month first year Billed yearly',
  },
  {
    product: 'Surfer',
    plan: 'Peace of Mind',
    basis: 'yearly',
    unit: 'month',
    detected: '2026-12-07',
    vendorUrl: 'https://surfer.ai/pricing/',
    archiveUrl: 'https://web.archive.org/web/20261009154810/https://surferseo.com/pricing/',
    archiveDay: '2026-10-09',
    oldText: 'Peace of Mind 299 USD per month Billed yearly',
    newText: 'Peace of Mind Regular price $359 /mo Cyber Week price $251.16 299 USD per month first year Billed yearly',
  },
  {
    product: 'Acuity Scheduling',
    plan: 'Premium',
    basis: 'monthly',
    unit: 'month',
    detected: '2026-12-07',
    vendorUrl: 'https://acuityscheduling.com/pricing',
    archiveUrl: 'https://web.archive.org/web/20261012052801/https://acuityscheduling.com/pricing',
    archiveDay: '2026-10-12',
    oldText: 'Premium price-annually $49 / month price-monthly $61 / month',
    newText: 'Premium price-annually $55 / month price-monthly $69 / month',
  },
  {
    product: 'Acuity Scheduling',
    plan: 'Premium',
    basis: 'yearly',
    unit: 'month',
    detected: '2026-12-07',
    vendorUrl: 'https://acuityscheduling.com/pricing',
    archiveUrl: 'https://web.archive.org/web/20261012052801/https://acuityscheduling.com/pricing',
    archiveDay: '2026-10-12',
    oldText: 'Premium price-annually $49 / month price-monthly $61 / month',
    newText: 'Premium price-annually $55 / month price-monthly $69 / month',
  },
  {
    product: 'Twenty',
    plan: 'Organization',
    basis: 'monthly',
    unit: 'month',
    detected: '2026-12-07',
    vendorUrl: 'https://twenty.com/pricing',
    archiveUrl: 'https://web.archive.org/web/20261019194533/https://twenty.com/pricing',
    archiveDay: '2026-10-19',
    oldText: 'Organization $19 /user/month',
    newText: 'Organization $39 /user/month',
  },
  {
    product: 'Keap',
    plan: 'starting',
    basis: 'monthly',
    unit: 'month',
    detected: '2026-12-07',
    vendorUrl: 'https://keap.com/pricing',
    archiveUrl: 'https://web.archive.org/web/20261103082003/https://keap.com/pricing',
    archiveDay: '2026-11-03',
    oldText: 'Starting at $ 299 /mo (Billed at $ 2,988 /year)',
    newText: 'Starting at $ 320 /mo (Billed at $ 3,195 /year)',
  },
  {
    product: 'Keap',
    plan: 'starting',
    basis: 'yearly',
    unit: 'year',
    detected: '2026-12-07',
    vendorUrl: 'https://keap.com/pricing',
    archiveUrl: 'https://web.archive.org/web/20261103082003/https://keap.com/pricing',
    archiveDay: '2026-11-03',
    oldText: 'Starting at $ 299 /mo (Billed at $ 2,988 /year)',
    newText: 'Starting at $ 320 /mo (Billed at $ 3,195 /year)',
  },
];

function slug(proof: Proof): string {
  return `${proof.product}-${proof.plan}-${proof.basis}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/** Changes the two extracts actually disagree on. A matching pair is not a change. */
export function provenChanges(): PriceChange[] {
  const rows: PriceChange[] = [];
  for (const proof of PROOFS) {
    const shift = priceShift(proof.oldText, proof.newText, proof.plan, proof.basis);
    if (!shift) continue;
    const basis = proof.basis === 'yearly' ? 'billed yearly' : 'billed monthly';
    const now = proof.unit === 'month' ? `${moneyText(shift.newAmount)}/month` : moneyText(shift.newAmount);
    const then = proof.unit === 'month' ? `${moneyText(shift.oldAmount)}/month` : moneyText(shift.oldAmount);
    rows.push({
      slug: slug(proof),
      product: proof.product,
      plan: proof.plan,
      basis: proof.basis,
      unit: proof.unit,
      oldAmount: shift.oldAmount,
      newAmount: shift.newAmount,
      detected: proof.detected,
      vendorUrl: proof.vendorUrl,
      archiveUrl: proof.archiveUrl,
      archiveDay: proof.archiveDay,
      kind: 'amount',
      hero: now,
      asks: [],
      livePhrase: String(shift.newAmount),
      sentence: `As of ${checkedLabel(proof.detected)}, ${proof.product} ${proof.plan} ${basis} is ${now}, where the ${checkedLabel(proof.archiveDay)} page listed ${then}.`,
    });
  }
  return rows;
}
