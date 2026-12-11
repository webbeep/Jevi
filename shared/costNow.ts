import { answerSlug } from './publicPage';
import { figuresIn } from './ground';

/** Read on 2026-12-11 from the vendor pricing page. A dollar is stored only when that page states it. */
export const COST_CHECKED = '2026-12-11';

export interface CostNow {
  id: string;
  product: string;
  plan: string;
  question: string;
  answer: string;
  quote: string;
  url: string;
  slug: string;
}

interface CostSeed {
  id: string;
  product: string;
  plan: string;
  quote: string;
  url: string;
  figure: string;
}

const SEEDS: CostSeed[] = [
  { id: 'sq-basic', product: 'Squarespace', plan: 'Basic', figure: '$25/mo', quote: 'Publish your personal or business website with the essentials. $25/mo', url: 'https://www.squarespace.com/pricing' },
  { id: 'sq-core', product: 'Squarespace', plan: 'Core', figure: '$39/mo', quote: 'Start selling with a foundation for service businesses. $39/mo', url: 'https://www.squarespace.com/pricing' },
  { id: 'sq-plus', product: 'Squarespace', plan: 'Plus', figure: '$65/mo', quote: 'Power an expanding inventory and grow your revenue. $65/mo', url: 'https://www.squarespace.com/pricing' },
  { id: 'sq-advanced', product: 'Squarespace', plan: 'Advanced', figure: '$139/mo', quote: 'Scale with the lowest fees to optimize operations. $139/mo', url: 'https://www.squarespace.com/pricing' },
  { id: 'cf-free', product: 'Cloudflare', plan: 'Free', figure: '$0', quote: "Free For personal or hobby projects that aren't business-critical. $0 /month", url: 'https://www.cloudflare.com/plans/' },
  { id: 'cf-pro-annual', product: 'Cloudflare', plan: 'Pro annual', figure: '$20', quote: "Pro For professional websites that aren't business-critical. $20 /mo billed annually, or $25/mo billed monthly", url: 'https://www.cloudflare.com/plans/' },
  { id: 'cf-pro-monthly', product: 'Cloudflare', plan: 'Pro monthly', figure: '$25/mo', quote: "Pro For professional websites that aren't business-critical. $20 /mo billed annually, or $25/mo billed monthly", url: 'https://www.cloudflare.com/plans/' },
  { id: 'cf-business', product: 'Cloudflare', plan: 'Business annual', figure: '$200', quote: 'Business For small businesses operating online. $200 /mo billed annually, or $250/mo billed monthly', url: 'https://www.cloudflare.com/plans/' },
  { id: 'nf-ads', product: 'Netflix', plan: 'Standard with ads', figure: '$8.99', quote: 'Standard with ads: $8.99 / month', url: 'https://help.netflix.com/en/node/24926' },
  { id: 'nf-standard', product: 'Netflix', plan: 'Standard', figure: '$19.99', quote: 'Standard: $19.99 / month', url: 'https://help.netflix.com/en/node/24926' },
  { id: 'nf-premium', product: 'Netflix', plan: 'Premium', figure: '$26.99', quote: 'Premium: $26.99 / month', url: 'https://help.netflix.com/en/node/24926' },
  { id: 'notion-free', product: 'Notion', plan: 'Free', figure: '$0', quote: 'Free $0 per seat / month', url: 'https://www.notion.com/pricing' },
  { id: 'notion-plus', product: 'Notion', plan: 'Plus', figure: '$10', quote: 'Plus $10 per seat / month', url: 'https://www.notion.com/pricing' },
  { id: 'notion-business', product: 'Notion', plan: 'Business', figure: '$20', quote: '$20 per seat / month', url: 'https://www.notion.com/pricing' },
  { id: 'gh-free', product: 'GitHub', plan: 'Free', figure: '$ 0 USD', quote: 'Free The basics for individuals and organizations $ 0 USD', url: 'https://github.com/pricing' },
  { id: 'gh-team', product: 'GitHub', plan: 'Team', figure: '$ 4 USD', quote: 'Team Advanced collaboration for individuals and organizations $ 4 USD per user / month', url: 'https://github.com/pricing' },
  { id: 'gh-enterprise', product: 'GitHub', plan: 'Enterprise', figure: '$ 21 USD', quote: 'Enterprise AI-powered development, governed at enterprise scale $ 21 USD per user / month', url: 'https://github.com/pricing' },
  { id: 'gh-lfs', product: 'GitHub', plan: 'Large File Storage', figure: '$5', quote: '$5 per month for 50 GB bandwidth and 50 GB of storage.', url: 'https://github.com/pricing' },
  { id: 'vercel-hobby', product: 'Vercel', plan: 'Hobby', figure: '$0/mo', quote: 'Hobby $0/mo.', url: 'https://vercel.com/pricing' },
  { id: 'vercel-pro', product: 'Vercel', plan: 'Pro', figure: '$20/mo', quote: 'Pro $20/mo.', url: 'https://vercel.com/pricing' },
];

function rowFrom(seed: CostSeed): CostNow {
  const question = `What does ${seed.product} ${seed.plan} cost now?`;
  const answer = `${seed.product} lists ${seed.plan} at ${seed.figure}. Checked ${COST_CHECKED}.`;
  return {
    id: seed.id,
    product: seed.product,
    plan: seed.plan,
    question,
    answer,
    quote: seed.quote,
    url: seed.url,
    slug: answerSlug(question),
  };
}

export const COST_NOW: CostNow[] = SEEDS.map(rowFrom);

export function costNowPages(): CostNow[] {
  return COST_NOW;
}

export function costNowBySlug(slug: string): CostNow | undefined {
  return COST_NOW.find((row) => row.slug === slug);
}

export function costNowFromQuery(query: string): CostNow | undefined {
  const key = query.trim().toLowerCase().replace(/\?+$/, '');
  return COST_NOW.find((row) => row.question.toLowerCase().replace(/\?+$/, '') === key);
}

/** Money and dates in the answer, other than the checked date, that the vendor quote does not contain. */
export function unquotedCostFigures(row: CostNow): string[] {
  const body = row.answer.replace(COST_CHECKED, ' ');
  const hay = row.quote.toLowerCase();
  return figuresIn(body).filter((figure) => !hay.includes(figure.toLowerCase()));
}
