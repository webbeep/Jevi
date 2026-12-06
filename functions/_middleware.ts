/**
 * One canonical host, no indexed search pages, and counts for crawlers and price-page landings.
 * Counts store a bot name or a referrer class, never an address, a user-agent, or a question.
 */
import { crawlerName, referrerClass } from '../shared/pricePage';
import { landingSubject, noteCrawler, notePriceLanding } from '../server/pricePages';
import type { Env } from '../server/util';

export const onRequest: PagesFunction<Env> = async (context) => {
  const url = new URL(context.request.url);
  if (url.hostname === 'www.zo.fyi') {
    url.hostname = 'zo.fyi';
    return Response.redirect(url.toString(), 301);
  }
  const response = await context.next();
  const bot = crawlerName(context.request.headers.get('user-agent'));
  const ref = url.pathname.startsWith('/price') ? referrerClass(context.request.headers.get('referer')) : undefined;
  if (bot || ref) {
    const cookie = context.request.headers.get('cookie');
    context.waitUntil((async () => {
      if (bot) await noteCrawler(context.env, bot);
      if (ref) {
        const subject = await landingSubject(cookie);
        if (subject) await notePriceLanding(context.env, ref, subject);
      }
    })());
  }
  if (url.pathname === '/' && url.searchParams.has('q')) {
    const marked = new Response(response.body, response);
    marked.headers.set('X-Robots-Tag', 'noindex');
    return marked;
  }
  return response;
};
