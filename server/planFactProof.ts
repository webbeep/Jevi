import { addedPhrase, phraseShift, type PriceChange } from '../shared/priceChange';
import { checkedLabel } from '../shared/pricePage';

interface FactProof {
  slug: string;
  product: string;
  plan: string;
  kind: 'limit' | 'basis' | 'free';
  detected: string;
  vendorUrl: string;
  archiveUrl: string;
  archiveDay: string;
  oldText: string;
  newText: string;
  oldPhrase: string;
  newPhrase: string;
  /** Set when the live page adds a line the archive page does not have. */
  added?: boolean;
  hero: string;
  asks: string[];
  nowFact: string;
  thenFact: string;
  /** Visible text on the vendor page. Defaults to newPhrase. Class names are not visible text. */
  livePhrase?: string;
}

/**
 * Extracts read on 2026-12-07.
 * A row is kept only when the archive extract and the live extract disagree.
 */
const FACTS: FactProof[] = [
  {
    slug: 'twenty-pro-workflow-credits',
    product: 'Twenty',
    plan: 'Pro',
    kind: 'basis',
    detected: '2026-12-07',
    vendorUrl: 'https://twenty.com/pricing',
    archiveUrl: 'https://web.archive.org/web/20261019194533/https://twenty.com/pricing',
    archiveDay: '2026-10-19',
    oldText: 'Pro $9 /user/month Full customization Create custom apps AI Agents with custom skills 50 workflow credits/year included',
    newText: '1 credit/user/month ≈ 10,000 workflow steps 4 credits/user/month ≈ 40,000 workflow steps',
    oldPhrase: '50 workflow credits/year',
    newPhrase: '1 credit/user/month',
    hero: '1 credit/user/month',
    asks: ['pro', 'workflow'],
    nowFact: 'includes 1 workflow credit per user per month, about 10,000 workflow steps',
    thenFact: 'included 50 workflow credits per year',
  },
  {
    slug: 'twenty-pro-ai-tasks',
    product: 'Twenty',
    plan: 'Pro',
    kind: 'limit',
    detected: '2026-12-07',
    vendorUrl: 'https://twenty.com/pricing',
    archiveUrl: 'https://web.archive.org/web/20261019194533/https://twenty.com/pricing',
    archiveDay: '2026-10-19',
    oldText: 'Pro $9 /user/month Full customization Create custom apps AI Agents with custom skills 50 workflow credits/year included Standard support',
    newText: 'Personal AI usage ≈ 100 AI tasks/week per member ≈ 500 AI tasks/week per member',
    oldPhrase: '50 workflow credits/year',
    newPhrase: '100 AI tasks/week per member',
    added: true,
    hero: 'about 100 AI tasks/week per member',
    asks: ['pro', 'ai task'],
    nowFact: 'lists about 100 AI tasks per week per member',
    thenFact: 'did not list an AI task allowance',
  },
  {
    slug: 'twenty-organization-ai-tasks',
    product: 'Twenty',
    plan: 'Organization',
    kind: 'limit',
    detected: '2026-12-07',
    vendorUrl: 'https://twenty.com/pricing',
    archiveUrl: 'https://web.archive.org/web/20261019194533/https://twenty.com/pricing',
    archiveDay: '2026-10-19',
    oldText: 'Organization $19 /user/month Everything in Pro Row-level permissions SAML/OIDC SSO Custom domain Priority support',
    newText: '≈ 100 AI tasks/week per member ≈ 500 AI tasks/week per member',
    oldPhrase: 'Organization $19',
    newPhrase: '500 AI tasks/week per member',
    added: true,
    hero: 'about 500 AI tasks/week per member',
    asks: ['organization', 'ai task'],
    nowFact: 'lists about 500 AI tasks per week per member',
    thenFact: 'did not list an AI task allowance',
  },
  {
    slug: 'twenty-organization-credits',
    product: 'Twenty',
    plan: 'Organization',
    kind: 'limit',
    detected: '2026-12-07',
    vendorUrl: 'https://twenty.com/pricing',
    archiveUrl: 'https://web.archive.org/web/20261019194533/https://twenty.com/pricing',
    archiveDay: '2026-10-19',
    oldText: 'Organization $19 /user/month Everything in Pro Row-level permissions SAML/OIDC SSO Custom domain Priority support',
    newText: '1 credit/user/month ≈ 10,000 workflow steps 4 credits/user/month ≈ 40,000 workflow steps',
    oldPhrase: 'Organization $19',
    newPhrase: '4 credits/user/month',
    added: true,
    hero: '4 credits/user/month',
    asks: ['organization', 'credit'],
    nowFact: 'includes 4 workflow credits per user per month, about 40,000 workflow steps',
    thenFact: 'did not list a per-user credit allowance',
  },
  {
    slug: 'learnworlds-learning-center-groups',
    product: 'LearnWorlds',
    plan: 'Learning Center',
    kind: 'limit',
    detected: '2026-12-07',
    vendorUrl: 'https://www.learnworlds.com/pricing/',
    archiveUrl: 'https://web.archive.org/web/20261009230946/https://www.learnworlds.com/pricing/',
    archiveDay: '2026-10-09',
    oldText: 'Everything in Pro Trainer, plus: Full white-label Run training for up to 10 client groups',
    newText: 'Everything in Pro Trainer, plus: Full white-label Train client groups of up to 200 users each',
    oldPhrase: 'up to 10 client groups',
    newPhrase: 'up to 200 users each',
    hero: 'up to 200 users each',
    asks: ['learning center', 'client group'],
    nowFact: 'trains client groups of up to 200 users each',
    thenFact: 'said training for up to 10 client groups',
  },
  {
    slug: 'learnworlds-starter-ai-credits',
    product: 'LearnWorlds',
    plan: 'Starter',
    kind: 'limit',
    detected: '2026-12-07',
    vendorUrl: 'https://www.learnworlds.com/pricing/',
    archiveUrl: 'https://web.archive.org/web/20261009230946/https://www.learnworlds.com/pricing/',
    archiveDay: '2026-10-09',
    oldText: '1,000 active learners /month 1 admin 300 AI credits /month',
    newText: '1,000 active learners /month 1 admin 300 3,000 AI credits /month 10x until Dec 31',
    oldPhrase: '300 AI credits /month',
    newPhrase: '10x until Dec 31',
    hero: '300 per month, 3,000 until Dec 31, 2026',
    asks: ['starter', 'ai credit'],
    nowFact: 'lists 300 AI credits per month and 3,000 until Dec 31, 2026 as a 10x promo',
    thenFact: 'listed 300 AI credits per month',
  },
  {
    slug: 'learnworlds-pro-trainer-ai-credits',
    product: 'LearnWorlds',
    plan: 'Pro Trainer',
    kind: 'limit',
    detected: '2026-12-07',
    vendorUrl: 'https://www.learnworlds.com/pricing/',
    archiveUrl: 'https://web.archive.org/web/20261009230946/https://www.learnworlds.com/pricing/',
    archiveDay: '2026-10-09',
    oldText: '2,000 active learners /month 5 admins 500 AI credits /month',
    newText: '2,000 active learners /month 5 admins 500 5,000 AI credits /month 10x until Dec 31',
    oldPhrase: '500 AI credits /month',
    newPhrase: '5,000 AI credits /month 10x until Dec 31',
    hero: '500 per month, 5,000 until Dec 31, 2026',
    asks: ['pro trainer', 'ai credit'],
    nowFact: 'lists 500 AI credits per month and 5,000 until Dec 31, 2026 as a 10x promo',
    thenFact: 'listed 500 AI credits per month',
  },
  {
    slug: 'learnworlds-learning-center-ai-credits',
    product: 'LearnWorlds',
    plan: 'Learning Center',
    kind: 'limit',
    detected: '2026-12-07',
    vendorUrl: 'https://www.learnworlds.com/pricing/',
    archiveUrl: 'https://web.archive.org/web/20261009230946/https://www.learnworlds.com/pricing/',
    archiveDay: '2026-10-09',
    oldText: '25 admins 1,000 AI credits /month',
    newText: '25 admins 1,000 10,000 AI credits /month 10x until Dec 31',
    oldPhrase: '1,000 AI credits /month',
    newPhrase: '10,000 AI credits /month 10x until Dec 31',
    hero: '1,000 per month, 10,000 until Dec 31, 2026',
    asks: ['learning center', 'ai credit'],
    nowFact: 'lists 1,000 AI credits per month and 10,000 until Dec 31, 2026 as a 10x promo',
    thenFact: 'listed 1,000 AI credits per month',
  },
  {
    slug: 'learnworlds-starter-enrollment',
    product: 'LearnWorlds',
    plan: 'Starter',
    kind: 'basis',
    detected: '2026-12-07',
    vendorUrl: 'https://www.learnworlds.com/pricing/',
    archiveUrl: 'https://web.archive.org/web/20261009230946/https://www.learnworlds.com/pricing/',
    archiveDay: '2026-10-09',
    oldText: 'STARTER 24 /month, billed annually 5 per paid enrollment 29 /month',
    newText: 'STARTER 44 /month, billed annually 5 per course enrollment 49 /month',
    oldPhrase: '5 per paid enrollment',
    newPhrase: '5 per course enrollment',
    hero: '$5 per course enrollment',
    asks: ['starter', 'enrollment'],
    nowFact: 'charges $5 per course enrollment',
    thenFact: 'said $5 per paid enrollment',
  },
  {
    slug: 'acuity-premium-monthly-basis',
    product: 'Acuity Scheduling',
    plan: 'Premium',
    kind: 'basis',
    detected: '2026-12-07',
    vendorUrl: 'https://acuityscheduling.com/pricing',
    archiveUrl: 'https://web.archive.org/web/20261012052801/https://acuityscheduling.com/pricing',
    archiveDay: '2026-10-12',
    oldText: 'Premium price-annually $49 / month price-monthly $61 / month',
    newText: 'Premium price-annually $55 / month price-monthly $69 / month',
    oldPhrase: 'price-monthly $61',
    newPhrase: 'price-monthly $69',
    hero: '$69 is billed monthly',
    asks: ['premium', '55', '69'],
    livePhrase: '$69 / month',
    nowFact: 'bills Premium at $69 per month month-to-month, and $55 per month is the yearly price',
    thenFact: 'billed Premium at $61 per month month-to-month, and $49 per month was the yearly price',
  },
  {
    slug: 'surfer-standard-regular',
    product: 'Surfer',
    plan: 'Standard',
    kind: 'basis',
    detected: '2026-12-07',
    vendorUrl: 'https://surfer.ai/pricing/',
    archiveUrl: 'https://web.archive.org/web/20261009154810/https://surferseo.com/pricing/',
    archiveDay: '2026-10-09',
    oldText: 'Standard 99 USD per month Billed yearly',
    newText: 'Standard Regular price $119 /mo 99 USD per month first year Billed yearly',
    oldPhrase: 'Standard 99 USD per month Billed yearly',
    newPhrase: 'Regular price $119',
    hero: '$119/month is the regular yearly price',
    asks: ['standard', '99'],
    nowFact: 'lists a regular Standard price of $119 per month billed yearly, and $99 is the first-year price',
    thenFact: 'listed Standard at $99 per month billed yearly',
  },
  {
    slug: 'keap-starting-versus-fee',
    product: 'Keap',
    plan: 'starting',
    kind: 'basis',
    detected: '2026-12-07',
    vendorUrl: 'https://keap.com/pricing',
    archiveUrl: 'https://web.archive.org/web/20261103082003/https://keap.com/pricing',
    archiveDay: '2026-11-03',
    oldText: 'Starting at $ 299 /mo (Billed at $ 2,988 /year)',
    newText: 'Starting at $ 320 /mo (Billed at $ 3,195 /year) $299 early termination fee',
    oldPhrase: 'Starting at $ 299 /mo',
    newPhrase: '$299 early termination fee',
    hero: '$320/month, and $299 is the early termination fee',
    asks: ['299'],
    nowFact: 'starts at $320 per month billed monthly, and $299 is an early termination fee',
    thenFact: 'listed a starting price of $299 per month',
  },
];

function row(proof: FactProof): PriceChange | undefined {
  const shifted = proof.added
    ? addedPhrase(proof.oldText, proof.newText, proof.newPhrase)
    : phraseShift(proof.oldText, proof.newText, proof.oldPhrase, proof.newPhrase);
  if (!shifted) return undefined;
  return {
    slug: proof.slug,
    product: proof.product,
    plan: proof.plan,
    basis: 'monthly',
    unit: 'month',
    oldAmount: 0,
    newAmount: 0,
    detected: proof.detected,
    vendorUrl: proof.vendorUrl,
    archiveUrl: proof.archiveUrl,
    archiveDay: proof.archiveDay,
    kind: proof.kind,
    hero: proof.hero,
    asks: proof.asks,
    livePhrase: proof.livePhrase ?? proof.newPhrase,
    sentence: `As of ${checkedLabel(proof.detected)}, ${proof.product} ${proof.plan} ${proof.nowFact}, where the ${checkedLabel(proof.archiveDay)} page ${proof.thenFact}.`,
  };
}

/** Limit, free-plan, and billing-basis rows the two extracts actually disagree on. */
export function factChanges(): PriceChange[] {
  return FACTS.map(row).filter((item): item is PriceChange => item !== undefined);
}
