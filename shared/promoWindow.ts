/**
 * Promo price, struck-through price, billing period, and end date.
 * A field is stored only when the vendor page states it. December 10, 2026.
 */

import { figuresIn } from './ground';

export interface PromoWindow {
  id: string;
  product: string;
  plan: string;
  /** monthly, yearly, or the purchase window. */
  aspect: 'monthly' | 'yearly' | 'window' | 'intro';
  url: string;
  /** Verbatim collapsed text from the vendor page. */
  quote: string;
  /** Sentence shown on /promos. Every figure in it is in the quote. */
  detail: string;
  hero: string;
}

const SLACK = 'https://slack.com/pricing';
const KLAVIYO = 'https://www.klaviyo.com/pricing';
const ELEVEN = 'https://elevenlabs.io/pricing';

export const PROMO_CHECKED = '2026-12-10';

export const PROMO_WINDOWS: readonly PromoWindow[] = [
  {
    id: 'slack-pro',
    product: 'Slack',
    plan: 'Pro',
    aspect: 'monthly',
    url: SLACK,
    quote: '50% off for 3 months* $8.75 $4.38 USD per user / month, when paying monthly $7.25 USD per user / month, when paying annually',
    detail: 'Slack Pro, when paying monthly, is $4.38 per user per month during 50% off for 3 months. The page shows $8.75 per user per month beside that price. When paying annually the page shows $7.25 per user per month.',
    hero: '$4.38/user',
  },
  {
    id: 'slack-business',
    product: 'Slack',
    plan: 'Business+',
    aspect: 'monthly',
    url: SLACK,
    quote: '50% off for 3 months* $18 $9 USD per user / month, when paying monthly $15 USD per user / month, when paying annually',
    detail: 'Slack Business+, when paying monthly, is $9 per user per month during 50% off for 3 months. The page shows $18 per user per month beside that price. When paying annually the page shows $15 per user per month.',
    hero: '$9/user',
  },
  {
    id: 'slack-window',
    product: 'Slack',
    plan: 'Pro or Business+',
    aspect: 'window',
    url: SLACK,
    quote: 'To be eligible for this limited-time offer, you must be purchasing the Slack Pro or Business+ plan online within the first 7 days of creating your team. For more information on Slack’s plans and features, see here Opens in new window . This 50% discount will only apply for the first 3 months from the date of your eligible upgraded plan (the “Discount Period”). After the Discount Period, Slack’s standard pricing will apply',
    detail: 'Slack says the 50% discount applies for the first 3 months from the date of the eligible upgraded plan. Pro or Business+ must be purchased online within the first 7 days of creating a team. The page does not state a calendar end date. After the Discount Period, Slack’s standard pricing applies.',
    hero: '3 months',
  },
  {
    id: 'klaviyo-marketing',
    product: 'Klaviyo',
    plan: 'Marketing',
    aspect: 'intro',
    url: KLAVIYO,
    quote: 'Recommended Marketing Scale across channels. Turn traffic into repeat customers. $25 $1 /month Get started Limited time: Get your first month of an eligible Klaviyo Marketing Plan for just $1 , for up to 5,000 active profiles.',
    detail: 'Klaviyo Marketing: the first month is $1 for up to 5,000 active profiles. The page shows $25 per month beside it. It calls the offer limited time and does not state an end date.',
    hero: '$1',
  },
  {
    id: 'eleven-starter-month',
    product: 'ElevenLabs',
    plan: 'Starter',
    aspect: 'monthly',
    url: ELEVEN,
    quote: 'Get your first month for only $1 Ends December 15\nStarter Billed monthly $1 first month Then $6 per month',
    detail: 'ElevenLabs Starter, billed monthly, is $1 the first month, then $6 per month. The page says that $1 first month ends December 15 and does not state a year.',
    hero: '$1',
  },
  {
    id: 'eleven-starter-year',
    product: 'ElevenLabs',
    plan: 'Starter',
    aspect: 'yearly',
    url: ELEVEN,
    quote: 'Billed yearly, $60 a year regular price $6 , now $5 /mo 2 months free',
    detail: 'ElevenLabs Starter, billed yearly, is $60 a year. The regular price is $6 per month, the page says now $5 per month, and the yearly plan includes 2 months free.',
    hero: '$5/mo',
  },
  {
    id: 'eleven-creator-month',
    product: 'ElevenLabs',
    plan: 'Creator',
    aspect: 'monthly',
    url: ELEVEN,
    quote: 'Creator Popular Billed monthly $11 first month Then $22 per month',
    detail: 'ElevenLabs Creator, billed monthly, is $11 the first month, then $22 per month.',
    hero: '$11',
  },
  {
    id: 'eleven-creator-year',
    product: 'ElevenLabs',
    plan: 'Creator',
    aspect: 'yearly',
    url: ELEVEN,
    quote: 'Billed yearly, $220 a year regular price $22 , now $18.33 /mo 2 months free',
    detail: 'ElevenLabs Creator, billed yearly, is $220 a year. The regular price is $22 per month, the page says now $18.33 per month, and the yearly plan includes 2 months free.',
    hero: '$18.33/mo',
  },
  {
    id: 'eleven-pro',
    product: 'ElevenLabs',
    plan: 'Pro',
    aspect: 'yearly',
    url: ELEVEN,
    quote: 'Pro Billed monthly $99 /mo Billed yearly, $990 a year regular price $99 , now $82.50 /mo 2 months free',
    detail: 'ElevenLabs Pro, billed monthly, is $99 per month. Billed yearly it is $990 a year. The regular price is $99 per month, the page says now $82.50 per month, and the yearly plan includes 2 months free.',
    hero: '$82.50/mo',
  },
  {
    id: 'eleven-scale',
    product: 'ElevenLabs',
    plan: 'Scale',
    aspect: 'yearly',
    url: ELEVEN,
    quote: 'Scale Billed monthly $299 /mo Billed yearly, $2,990 a year regular price $299 , now $249.17 /mo 2 months free',
    detail: 'ElevenLabs Scale, billed monthly, is $299 per month. Billed yearly it is $2,990 a year. The regular price is $299 per month, the page says now $249.17 per month, and the yearly plan includes 2 months free.',
    hero: '$249.17/mo',
  },
];

const PROMO_SIGNAL = /50\s*%|3 months|first[- ]month|struck|beside|crossed|crosses out|7 days|discount period|end date|ends december|limited time|months free|regular price|active profiles/i;

function productOf(text: string): string | undefined {
  if (/\bslack\b/.test(text)) return 'Slack';
  if (/\bklaviyo\b/.test(text)) return 'Klaviyo';
  if (/elevenlabs|eleven labs/.test(text)) return 'ElevenLabs';
  return undefined;
}

function mentionsPlan(text: string, plan: string): boolean {
  if (plan === 'Pro or Business+') return /\bpro\b/.test(text) && /business\s*\+|business plus/.test(text);
  if (plan === 'Business+') return /business\s*\+|business plus/.test(text);
  if (plan === 'Pro') return /\bpro\b/.test(text) && !/business\s*\+|business plus/.test(text);
  if (plan === 'Marketing') return /marketing/.test(text);
  if (plan === 'Starter') return /starter/.test(text);
  if (plan === 'Creator') return /creator/.test(text);
  if (plan === 'Scale') return /\bscale\b/.test(text);
  return false;
}

function wantsWindow(text: string): boolean {
  return /how many days|7 days|how many months|discount period|calendar end|end date|after the discount|standard pricing/.test(text);
}

/** The stored windows the question names. A plain annual price, with no promo word, stays on the price list. */
export function promoWindowsFor(query: string): PromoWindow[] {
  const text = query.toLowerCase();
  const product = productOf(text);
  if (!product || !PROMO_SIGNAL.test(text)) return [];
  if (wantsWindow(text)) {
    const window = PROMO_WINDOWS.filter((card) => card.product === product && (card.aspect === 'window' || card.aspect === 'intro'));
    const dated = PROMO_WINDOWS.filter((card) => card.product === product && card.aspect === 'monthly' && /december|first month/.test(card.quote.toLowerCase()) && /december|first month|\$1/.test(text));
    const pool = dated.length && /eleven/.test(text) ? dated : window;
    const namedWindow = pool.filter((card) => mentionsPlan(text, card.plan));
    if (namedWindow.length) return namedWindow;
    if (pool.length) return pool;
  }
  let cards = PROMO_WINDOWS.filter((card) => card.product === product);
  const named = cards.filter((card) => mentionsPlan(text, card.plan));
  if (named.length) cards = named;
  if (/yearly|annually|regular price|months free/.test(text) && !/paying monthly|billed monthly|first[- ]month/.test(text)) {
    const yearly = cards.filter((card) => card.aspect === 'yearly');
    if (yearly.length) cards = yearly;
  } else if (/paying monthly|billed monthly|first[- ]month|beside|50% off/.test(text)) {
    const monthly = cards.filter((card) => card.aspect === 'monthly' || card.aspect === 'intro');
    if (monthly.length) cards = monthly;
  }
  return [...cards];
}

export function promoAsk(query: string): boolean {
  return promoWindowsFor(query).length > 0;
}

export interface PromoQuote {
  id: string;
  hero: string;
  plan: string;
  sentence: string;
  url: string;
  snapshot: string;
}

export function promoQuote(query: string): PromoQuote {
  const cards = promoWindowsFor(query);
  const one = cards.length === 1 ? cards[0] : undefined;
  return {
    id: cards.map((card) => card.id).join('+') || 'none',
    hero: one?.hero ?? '',
    plan: cards.map((card) => `${card.product} ${card.plan}`).join('; '),
    sentence: cards.map((card) => card.detail).join(' '),
    url: cards[0]?.url ?? SLACK,
    snapshot: cards.map((card) => card.quote).join('\n'),
  };
}

export function promoPageLines(): string[] {
  return PROMO_WINDOWS.map((card) => card.detail);
}

/** Figures in a promo sentence that the stored quote does not contain. */
export function unquotedPromoFigures(): string[] {
  const missing: string[] = [];
  for (const card of PROMO_WINDOWS) {
    for (const figure of figuresIn(card.detail)) {
      if (!card.quote.toLowerCase().includes(figure.toLowerCase())) missing.push(`${card.id}:${figure}`);
    }
  }
  return missing;
}
