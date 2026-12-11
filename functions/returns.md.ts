import { pageCacheHeaders } from '../server/pageCache';
import { returnWindowsMarkdown } from '../shared/holidayReturns';

/** The same stored windows as /returns, as markdown. */
export const onRequestGet: PagesFunction = async () => {
  return new Response(returnWindowsMarkdown(), {
    headers: pageCacheHeaders('text/markdown; charset=utf-8'),
  });
};
