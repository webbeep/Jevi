import { isOwner } from '../../server/auth/gate';
import { d1 } from '../../server/auth/env';
import { usageCounts, weeklyCohorts, type RetentionEvent } from '../../server/auth/retention';
import { currentUser } from '../../server/auth/session';
import { json, type Env } from '../../server/util';

/** Owner-only weekly retention. Subject keys and emails stay in the database. */
export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const user = await currentUser(request, env);
  if (!isOwner(user, env)) return json({ error: 'Not found' }, 404);
  const db = d1(env);
  if (!db) return json({ weeks: [], usage: { share: 0, save: 0, watch: 0, vendor: 0 } });
  const since = new Date(Date.now() - 120 * 86400000).toISOString();
  const rows = await db
    .prepare(
      `SELECT name, created_at, subject_key, props_json FROM events
       WHERE name IN ('answer_done', 'return_visit') AND subject_key IS NOT NULL AND created_at >= ?1
       ORDER BY created_at LIMIT 5000`,
    )
    .bind(since)
    .all<RetentionEvent>();
  const counts = await db
    .prepare(`SELECT name, COUNT(*) AS n FROM events WHERE name IN ('share_click', 'save_click', 'watch_price', 'vendor_click') GROUP BY name`)
    .all<{ name: string; n: number }>();
  return json({ weeks: weeklyCohorts(rows.results ?? []), usage: usageCounts(counts.results ?? []) });
};
