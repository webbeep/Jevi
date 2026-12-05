import { rereadWatches } from '../server/watchRead';
import type { Env } from '../server/util';

/**
 * Daily reread. Not on the search path.
 * Pages deploy rejects a cron in wrangler.toml, so the schedule is the project
 * cron trigger: 15 13 * * *.
 */
export function onScheduled(
  _controller: unknown,
  env: Env,
  ctx: { waitUntil: (work: Promise<unknown>) => void },
): void {
  ctx.waitUntil(rereadWatches(env).then(() => undefined));
}
