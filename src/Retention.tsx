import { useEffect, useState } from 'react';

interface UsageCounts {
  share: number;
  save: number;
  watch: number;
  vendor: number;
}

interface CohortWeek {
  week: string;
  size: number;
  d1: number | null;
  d7: number | null;
  d14: number | null;
  d28: number | null;
}

const cells = [
  ['d1', 'Day 1'],
  ['d7', 'Day 7'],
  ['d14', 'Day 14'],
  ['d28', 'Day 28'],
] as const;

function pct(count: number | null, size: number): string {
  if (count == null) return '—';
  if (!size) return '0%';
  return `${Math.round((count / size) * 100)}%`;
}

/** Weekly cohorts of first finished answers. Opened by the owner; everyone else sees a closed page. */
export function RetentionView() {
  const [weeks, setWeeks] = useState<CohortWeek[] | null>(null);
  const [usage, setUsage] = useState<UsageCounts | null>(null);
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    const load = async () => {
      const res = await fetch('/api/retention', { credentials: 'same-origin' });
      if (!res.ok) {
        setClosed(true);
        return;
      }
      const data = (await res.json()) as { weeks?: CohortWeek[]; usage?: UsageCounts };
      setWeeks(Array.isArray(data.weeks) ? data.weeks : []);
      setUsage(data.usage ?? { share: 0, save: 0, watch: 0, vendor: 0 });
    };
    void load().catch(() => setClosed(true));
  }, []);

  return (
    <main className="mx-auto w-full max-w-[720px] px-4 pb-16 pt-8">
      <h1 className="text-[22px] font-medium tracking-tight">Retention</h1>
      <p className="mt-2 text-[14px] text-muted-foreground">First finished answer, by week. How many of those devices came back.</p>
      {usage ? (
        <p className="mt-4 text-[14px]" data-testid="usage-counts">
          Share {usage.share} · Save {usage.save} · Watch price {usage.watch} · Vendor clicks {usage.vendor ?? 0}
        </p>
      ) : null}
      {closed ? <p className="mt-8 text-[14px]">Sign in to view this.</p> : null}
      {weeks && !weeks.length ? <p className="mt-8 text-[14px] text-muted-foreground">No finished answers yet.</p> : null}
      {weeks && weeks.length ? (
        <table className="mt-8 w-full text-left text-[13px]">
          <thead className="text-muted-foreground">
            <tr>
              <th className="py-2 font-medium">Week</th>
              <th className="py-2 font-medium">People</th>
              {cells.map(([, label]) => (
                <th key={label} className="py-2 font-medium">{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((week) => (
              <tr key={week.week} className="border-t border-foreground/10">
                <td className="py-2">{week.week}</td>
                <td className="py-2">{week.size}</td>
                {cells.map(([key]) => (
                  <td key={key} className="py-2" data-count={week[key] ?? ''}>{pct(week[key], week.size)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </main>
  );
}
