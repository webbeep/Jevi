import { rereadWatches } from '../server/watchRead';
import type { Env } from '../server/util';

/** Daily reread. Not on the search path. */
export function onScheduled(
  _controller: unknown,
  env: Env,
  ctx: { waitUntil: (work: Promise<unknown>) => void },
): void {
  ctx.waitUntil(rereadWatches(env).then(() => undefined));
}
