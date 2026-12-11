import { pageCacheHeaders } from '../server/pageCache';
import { retailSalesMarkdown } from '../shared/retailDeals';

/** The same sales as /deals, as markdown. */
export const onRequestGet: PagesFunction = async () => {
  return new Response(retailSalesMarkdown(), {
    headers: pageCacheHeaders('text/markdown; charset=utf-8'),
  });
};
