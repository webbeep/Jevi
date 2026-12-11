import { pageCacheHeaders } from '../server/pageCache';
import { priceAdjustMarkdown } from '../shared/priceAdjust';

/** The same stored quotes as /price-adjust, as markdown. */
export const onRequestGet: PagesFunction = async () => {
  return new Response(priceAdjustMarkdown(), {
    headers: pageCacheHeaders('text/markdown; charset=utf-8'),
  });
};
