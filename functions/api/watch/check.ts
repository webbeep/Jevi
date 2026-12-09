import { watchCronAuthorized, rereadWatches } from '../../../server/watchRead';
import { reverifyTopVendors } from '../../../server/priceChanges';
import { refreshPricePages } from '../../../server/pricePages';
import type { Env } from '../../../server/util';
import { json } from '../../../server/util';

/** The daily worker rereads vendor pages here. A search never calls this. */
export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!watchCronAuthorized(request.headers.get('x-zo-watch'), env.ZO_WATCH_CRON)) {
    return new Response(null, { status: 401, headers: { 'cache-control': 'no-store' } });
  }
  const updated = await rereadWatches(env);
  const prices = await refreshPricePages(env).catch(() => 0);
  const reverified = await reverifyTopVendors(env).catch(() => 0);
  return json({ updated, prices, reverified }, 200, { 'cache-control': 'no-store' });
};
