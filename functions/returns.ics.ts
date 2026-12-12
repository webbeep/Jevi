import { headResponse, pageCacheHeaders } from '../server/pageCache';
import { returnCalendarIcs } from '../shared/holidayReturns';

/** Last return days already on /returns, as a calendar. */
export const onRequestGet: PagesFunction = async () => {
  return new Response(returnCalendarIcs(), {
    headers: pageCacheHeaders('text/calendar; charset=utf-8'),
  });
};

export const onRequestHead: PagesFunction = async (context) => headResponse(await onRequestGet(context));
