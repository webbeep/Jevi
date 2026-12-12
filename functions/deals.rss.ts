import { headResponse } from '../server/pageCache';
import { retailSalesRss } from '../shared/retailDeals';

/** The same sales as /deals, as RSS. One item per dated sale. */
export const onRequestGet: PagesFunction = async ({ request }) => {
  const origin = new URL(request.url).origin;
  return new Response(retailSalesRss(origin), {
    headers: { 'content-type': 'application/rss+xml; charset=utf-8', 'cache-control': 'public, max-age=600' },
  });
};

export const onRequestHead: PagesFunction = async (context) => headResponse(await onRequestGet(context));
