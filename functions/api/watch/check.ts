import { watchCronAuthorized, rereadWatches } from '../../../server/watchRead';
import type { Env } from '../../../server/util';
import { json } from '../../../server/util';

/** The daily worker rereads vendor pages here. A search never calls this. */
export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!watchCronAuthorized(request.headers.get('x-zo-watch'), env.ZO_WATCH_CRON)) {
    return new Response(null, { status: 401, headers: { 'cache-control': 'no-store' } });
  }
  const updated = await rereadWatches(env);
  return json({ updated }, 200, { 'cache-control': 'no-store' });
};
