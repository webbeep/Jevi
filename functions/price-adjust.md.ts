import { priceAdjustMarkdown } from '../shared/priceAdjust';

/** The same stored quotes as /price-adjust, as markdown. */
export const onRequestGet: PagesFunction = async () => {
  return new Response(priceAdjustMarkdown(), {
    headers: { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'public, max-age=600' },
  });
};
