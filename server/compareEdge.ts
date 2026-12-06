/**
 * ComparEdge is a disagreement trigger, not a source we publish.
 * Their API license allows an internal check. Their figures are not shown,
 * and this module is not used while a search is answering.
 */

export interface CompareTier {
  name: string;
  monthly: number | null;
  annual: number | null;
}

export interface Disagreement {
  plan: string;
  period: 'month' | 'annual';
  ours: number | null;
  theirs: number;
}

function slugFor(vendorId: string, plan: string, annual: boolean): string {
  const body = `${vendorId} ${plan}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  if (annual && !body.endsWith('-annual')) return `${body}-annual`;
  return body;
}

function same(left: number, right: number): boolean {
  return Math.round(left * 100) === Math.round(right * 100);
}

/** Published dollars that are not ComparEdge's dollar for that plan and period. */
export function disagreements(
  vendorId: string,
  pages: readonly { slug: string; amount: number }[],
  tiers: readonly CompareTier[],
): Disagreement[] {
  const out: Disagreement[] = [];
  for (const tier of tiers) {
    const monthly = pages.find((page) => page.slug === slugFor(vendorId, tier.name, false));
    const annual = pages.find((page) => page.slug === slugFor(vendorId, tier.name, true));
    if (tier.monthly != null && tier.monthly > 0 && monthly && !same(monthly.amount, tier.monthly)) {
      out.push({ plan: tier.name, period: 'month', ours: monthly.amount, theirs: tier.monthly });
    }
    if (tier.annual != null && tier.annual > 0 && annual && !same(annual.amount, tier.annual)) {
      out.push({ plan: tier.name, period: 'annual', ours: annual.amount, theirs: tier.annual });
    }
    if (
      tier.monthly != null && tier.annual != null && tier.monthly > 0 && tier.annual > 0
      && !same(tier.monthly, tier.annual) && monthly && same(monthly.amount, tier.annual)
    ) {
      out.push({ plan: tier.name, period: 'month', ours: monthly.amount, theirs: tier.monthly });
    }
  }
  return out;
}

/** Owned tier prices only. A missing product or a failed call returns nothing. */
export async function comparedgeTiers(slug: string): Promise<CompareTier[] | undefined> {
  try {
    const res = await fetch(
      `https://comparedge.com/api/v2/pricing/${encodeURIComponent(slug)}?depth=summary&fields=tiers`,
      { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(5000) },
    );
    if (!res.ok) return undefined;
    const data = await res.json() as {
      license?: { tiers?: string };
      tiers?: { name?: string; price?: number | null; priceAnnual?: number | null }[];
    };
    if (data.license?.tiers && data.license.tiers !== 'owned') return undefined;
    return (data.tiers ?? [])
      .filter((tier) => typeof tier.name === 'string' && tier.name.length > 0)
      .map((tier) => ({
        name: tier.name as string,
        monthly: typeof tier.price === 'number' ? tier.price : null,
        annual: typeof tier.priceAnnual === 'number' ? tier.priceAnnual : null,
      }));
  } catch {
    return undefined;
  }
}
