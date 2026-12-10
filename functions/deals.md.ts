import { retailSalesMarkdown } from '../shared/retailDeals';

/** The same sales as /deals, as markdown. */
export const onRequestGet: PagesFunction = async () => {
  return new Response(retailSalesMarkdown(), {
    headers: { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'public, max-age=600' },
  });
};
