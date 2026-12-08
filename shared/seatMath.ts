/**
 * Seat floors and blocks a vendor page states.
 * A rule is stored only when that page states it. A missing rule is not a guess of one seat each.
 */

import { checkedLabel, moneyText, planBase, type BillingView } from './pricePage';

export interface SeatStep {
  /** People at or under this count use this block. Absent on the last step. */
  through?: number;
  size: number;
}

export interface SeatRule {
  product: string;
  /** Plan names on the pricing page. A renamed plan is listed beside the old stored name. */
  plans: readonly string[];
  min: number;
  steps: readonly SeatStep[];
  /** The vendor page that states the floor and the blocks. */
  url: string;
  /** What the page calls one billed unit. */
  each: string;
  /** The only stored rate is the per-month price when the plan is billed yearly. */
  yearlyRateOnly?: boolean;
  /** The page's own seat sentence, not a paraphrase of a third-party lead. */
  stated: string;
}

export const SEAT_RULES: readonly SeatRule[] = [
  {
    product: 'Asana',
    plans: ['Starter', 'Advanced', 'Unlimited'],
    min: 2,
    steps: [
      { through: 5, size: 1 },
      { through: 30, size: 5 },
      { through: 100, size: 10 },
      { through: 500, size: 25 },
      { size: 50 },
    ],
    url: 'https://asana.com/pricing',
    each: 'user',
    stated: 'Plans are designed for 2 members. Between 2 and 5 total users, seats are added in increments of 1. Up to 30 total users, seats are added in increments of 5. Up to 100 total users, seats are added in increments of 10. Up to 500 total users, seats are added in increments of 25. More than 500 users, seats are added in increments of 50.',
  },
  {
    product: 'Monday',
    plans: ['Basic', 'Standard', 'Pro'],
    min: 3,
    steps: [
      { through: 3, size: 1 },
      { through: 5, size: 5 },
      { size: 5 },
    ],
    url: 'https://support.monday.com/hc/en-us/articles/4405633151634-Plans-and-pricing-for-monday-com',
    each: 'seat',
    yearlyRateOnly: true,
    stated: 'Pricing works per group of seats. Plans start at a minimum of 3 seats, and then ascend in multiples of 5. A team of 4 uses the 5-seat option. A team of 6 uses the 10-seat plan.',
  },
  {
    product: 'Slack',
    plans: ['Pro', 'Business+'],
    min: 1,
    steps: [{ size: 1 }],
    url: 'https://slack.com/help/articles/218915077-Slacks-fair-billing-policy',
    each: 'user',
    stated: 'A paid plan bills every active member. The minimum is one member if every member is inactive.',
  },
];

export function seatRuleFor(product: string, plan: string): SeatRule | undefined {
  const name = planBase(plan).toLowerCase();
  return SEAT_RULES.find((rule) => rule.product.toLowerCase() === product.toLowerCase() && rule.plans.some((item) => item.toLowerCase() === name));
}

/** Billed seats for this many people. The steps are the blocks the vendor page states. */
export function billedSeats(people: number, rule: SeatRule): number {
  const count = Math.max(0, Math.floor(people));
  const seats = Math.max(count, rule.min);
  for (const step of rule.steps) {
    if (step.through !== undefined && count > step.through) continue;
    if (step.size <= 1) return seats;
    return Math.max(rule.min, Math.ceil(seats / step.size) * step.size);
  }
  const last = rule.steps[rule.steps.length - 1];
  if (!last || last.size <= 1) return seats;
  return Math.max(rule.min, Math.ceil(seats / last.size) * last.size);
}

export type SeatBasis = 'monthly' | 'yearly';
export type SeatPeriod = 'month' | 'year';

export function seatAsk(query: string): boolean {
  return /\b\d+\s+(?:people|person)\b/i.test(query) && /\bbilled\b/i.test(query) && /\b(?:monthly|yearly|annually)\b/i.test(query) && /\btotal\b/i.test(query);
}

export function peopleAsked(query: string): number | undefined {
  const match = query.match(/\b(\d+)\s+(?:people|person)\b/i);
  if (!match) return undefined;
  const people = Number(match[1]);
  return Number.isInteger(people) && people > 0 && people < 10000 ? people : undefined;
}

export function basisAsked(query: string): SeatBasis | undefined {
  if (/\bmonthly\b/i.test(query)) return 'monthly';
  if (/\b(?:yearly|annually)\b/i.test(query)) return 'yearly';
  return undefined;
}

export function periodAsked(query: string): SeatPeriod | undefined {
  if (/\btotal per year\b/i.test(query)) return 'year';
  if (/\btotal per month\b/i.test(query)) return 'month';
  return undefined;
}

/** Per-month rate for this billing basis. A yearly-only stored rate is not used as a monthly price. */
export function seatRate(view: BillingView, basis: SeatBasis, rule: SeatRule): number | undefined {
  if (basis === 'yearly') {
    if (view.yearlyPerMonth !== undefined) return view.yearlyPerMonth;
    if (rule.yearlyRateOnly && view.monthly !== undefined) return view.monthly;
    return undefined;
  }
  if (rule.yearlyRateOnly) return undefined;
  return view.monthly;
}

export function seatMoney(rate: number, seats: number, months: number): number {
  return Math.round(rate * 100) * seats * months / 100;
}

const STRUCK = /struck-through price is \$(\d+(?:\.\d{2})?)/i;

/** The ongoing monthly rate, when the stored amount is a short promo and the page states the struck price. */
export function ongoingMonthly(view: BillingView): number | undefined {
  const line = (view.extra ?? []).find((item) => STRUCK.test(item));
  const match = line?.match(STRUCK);
  return match ? Number(match[1]) : undefined;
}

export interface SeatTotal {
  people: number;
  seats: number;
  basis: SeatBasis;
  period: SeatPeriod;
  /** The figure the question asks for. */
  total: number;
  rate: number;
  rule: SeatRule;
  /** Promo monthly total, when the page states a short intro price beside the ongoing rate. */
  introTotal?: number;
}

export function seatTotal(view: BillingView, people: number, basis: SeatBasis, period: SeatPeriod): SeatTotal | undefined {
  const rule = seatRuleFor(view.product, view.plan);
  if (!rule) return undefined;
  const seats = billedSeats(people, rule);
  const yearly = seatRate(view, 'yearly', rule);
  const monthly = seatRate(view, 'monthly', rule);
  const ongoing = ongoingMonthly(view);
  if (basis === 'yearly') {
    if (yearly === undefined) return undefined;
    const total = period === 'year' ? seatMoney(yearly, seats, 12) : seatMoney(yearly, seats, 1);
    return { people, seats, basis, period, total, rate: yearly, rule };
  }
  if (monthly === undefined) return undefined;
  const rate = ongoing ?? monthly;
  const intro = ongoing !== undefined && monthly !== ongoing;
  if (period === 'year' && intro) return undefined;
  const introTotal = intro ? seatMoney(monthly, seats, 1) : undefined;
  const total = period === 'year' ? seatMoney(rate, seats, 12) : seatMoney(rate, seats, 1);
  return { people, seats, basis, period, total, rate, rule, introTotal };
}

export function displayPlan(view: BillingView): string {
  if (view.product === 'Asana' && planBase(view.plan) === 'Unlimited') return 'Advanced';
  return planBase(view.plan);
}

/** One sentence. The billed seat count, the vendor URL, and the checked date are in it. */
export function seatSentence(view: BillingView, total: SeatTotal, checked: string): string {
  const plan = displayPlan(view);
  const basis = total.basis === 'yearly' ? 'yearly' : 'monthly';
  const period = total.period === 'year' ? 'per year' : 'per month';
  const unit = `${moneyText(total.rate)}/${total.rule.each}/month`;
  const head = `${total.people} people on ${view.product} ${plan} billed ${basis} is ${total.seats} billed ${total.seats === 1 ? 'seat' : 'seats'} at ${unit}, ${moneyText(total.total)} ${period}`;
  const intro = total.introTotal !== undefined && total.period === 'month'
    ? `. The page also shows ${moneyText(total.introTotal)} for the first 3 months`
    : '';
  const priceUrl = view.vendorUrl;
  const ruleUrl = total.rule.url === priceUrl ? '' : `, seat rule ${total.rule.url}`;
  return `${head}${intro}, from ${priceUrl}${ruleUrl}, checked ${checked}. ${total.rule.stated}`;
}

export const SEAT_HEADCOUNTS = [1, 6, 11, 31] as const;

/** The seats-page sentence for one plan. It matches the visible line and the FAQ answer. */
export function seatPageLine(view: BillingView): string | undefined {
  const costs = yearlyCosts(view);
  const rule = seatRuleFor(view.product, view.plan);
  if (!costs || !rule) return undefined;
  const plan = displayPlan(view);
  const bits = costs.map((row) => `${row.people} ${row.people === 1 ? 'person' : 'people'} is ${moneyText(row.total)} a year for ${row.seats} billed ${row.seats === 1 ? 'seat' : 'seats'}`);
  const ruleUrl = rule.url === view.vendorUrl ? '' : ` Seat rule: ${rule.url}.`;
  return `${view.product} ${plan} seat floor is ${rule.min}. ${rule.stated} Billed yearly, ${bits.join('; ')}, from ${view.vendorUrl}, checked ${checkedLabel(view.checked)}.${ruleUrl}`;
}

export function seatPageLines(views: readonly BillingView[]): string[] {
  const lines: string[] = [];
  const seen = new Set<string>();
  for (const view of views) {
    const line = seatPageLine(view);
    const key = `${view.product}|${displayPlan(view)}`;
    if (!line || seen.has(key)) continue;
    seen.add(key);
    lines.push(line);
  }
  return lines;
}

/** Yearly cost at the headcounts the seats page lists. */
export function yearlyCosts(view: BillingView): { people: number; seats: number; total: number }[] | undefined {
  const rule = seatRuleFor(view.product, view.plan);
  if (!rule) return undefined;
  const rows = [];
  for (const people of SEAT_HEADCOUNTS) {
    const total = seatTotal(view, people, 'yearly', 'year');
    if (!total) return undefined;
    rows.push({ people, seats: total.seats, total: total.total });
  }
  return rows;
}
