import { returnWindowsMarkdown } from '../shared/holidayReturns';

/** The same stored windows as /returns, as markdown. */
export const onRequestGet: PagesFunction = async () => {
  return new Response(returnWindowsMarkdown(), {
    headers: { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'public, max-age=600' },
  });
};
