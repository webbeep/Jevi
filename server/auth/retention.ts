/** One stored event. Subject keys stay on the server; the weekly view never returns them. */
export interface RetentionEvent {
  name: string;
  created_at: string;
  subject_key: string | null;
  props_json: string | null;
}

export interface CohortWeek {
  /** Monday of the week the device finished its first answer, UTC, YYYY-MM-DD. */
  week: string;
  size: number;
  /** Devices that came back that many days later. Null when the week is not old enough. */
  d1: number | null;
  d7: number | null;
  d14: number | null;
  d28: number | null;
}

const WINDOWS = [1, 7, 14, 28] as const;

function weekStart(at: number): string {
  const day = new Date(at);
  const utc = Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate());
  const monday = utc - ((day.getUTCDay() + 6) % 7) * 86400000;
  return new Date(monday).toISOString().slice(0, 10);
}

function returnDay(props: string | null): 1 | 7 | 14 | 28 | undefined {
  if (!props) return undefined;
  try {
    const parsed = JSON.parse(props) as { day?: unknown };
    if (parsed.day === 1 || parsed.day === 7 || parsed.day === 14 || parsed.day === 28) return parsed.day;
  } catch {
    return undefined;
  }
  return undefined;
}

/** Anonymous totals. The rows are names and counts, never a question. */
export function usageCounts(rows: readonly { name: string; n: number | string }[]): { share: number; save: number; watch: number; vendor: number } {
  const n = (name: string) => {
    const row = rows.find((item) => item.name === name);
    const count = Number(row?.n);
    return Number.isFinite(count) ? count : 0;
  };
  return { share: n('share_click'), save: n('save_click'), watch: n('watch_price'), vendor: n('vendor_click') };
}

/**
 * Weekly cohorts of first finished answers, and how many of those devices came back
 * on day 1, 7, 14, and 28. A week that has not had time for a window is left blank.
 */

export function weeklyCohorts(events: readonly RetentionEvent[], now = new Date()): CohortWeek[] {
  const first = new Map<string, number>();
  for (const event of events) {
    if (event.name !== 'answer_done' || !event.subject_key) continue;
    const at = Date.parse(event.created_at);
    if (!Number.isFinite(at)) continue;
    const prev = first.get(event.subject_key);
    if (prev === undefined || at < prev) first.set(event.subject_key, at);
  }
  const returns = new Map<string, Set<number>>();
  for (const event of events) {
    if (event.name !== 'return_visit' || !event.subject_key || !first.has(event.subject_key)) continue;
    const day = returnDay(event.props_json);
    if (!day) continue;
    const got = returns.get(event.subject_key) ?? new Set<number>();
    got.add(day);
    returns.set(event.subject_key, got);
  }
  const buckets = new Map<string, { size: number; d: Record<number, number> }>();
  for (const [key, at] of first) {
    const week = weekStart(at);
    const bucket = buckets.get(week) ?? { size: 0, d: { 1: 0, 7: 0, 14: 0, 28: 0 } };
    bucket.size += 1;
    const got = returns.get(key);
    if (got) for (const day of WINDOWS) if (got.has(day)) bucket.d[day] += 1;
    buckets.set(week, bucket);
  }
  const nowMs = now.getTime();
  return [...buckets.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([week, bucket]) => {
      const start = Date.parse(`${week}T00:00:00.000Z`);
      const ready = (day: number) => nowMs >= start + (6 + day) * 86400000;
      return {
        week,
        size: bucket.size,
        d1: ready(1) ? bucket.d[1] : null,
        d7: ready(7) ? bucket.d[7] : null,
        d14: ready(14) ? bucket.d[14] : null,
        d28: ready(28) ? bucket.d[28] : null,
      };
    });
}
