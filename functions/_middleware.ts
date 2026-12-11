/**
 * One canonical host, no indexed search pages, and counts for crawlers and price-page landings.
 * Counts store a bot name or a referrer class, never an address, a user-agent, or a question.
 */
import { isCrawler } from '../shared/crawler';
import { crawlerName, referrerClass } from '../shared/pricePage';
import { noteDataFetch } from '../server/dataAccess';
import { readFactCache, storeFactCache } from '../server/factCache';
import { readVisitorCache, storeVisitorCache } from '../server/pageCache';
import { questionStampForPath } from '../shared/questionPage';
import { landingPath, landingSubject, noteCrawler, notePathHit, notePriceLanding } from '../server/pricePages';
import type { Env } from '../server/util';

export const onRequest: PagesFunction<Env> = async (context) => {
  const url = new URL(context.request.url);
  if (url.hostname === 'www.zo.fyi') {
    url.hostname = 'zo.fyi';
    return Response.redirect(url.toString(), 301);
  }
  const sha = context.env?.CF_PAGES_COMMIT_SHA;
  const edgeHit = await readVisitorCache(context.request, sha);
  const stamp = questionStampForPath(url.pathname);
  const hit = edgeHit ?? await readFactCache(context.request, url.pathname, stamp);
  const response = hit ?? await storeFactCache(context.request, url.pathname, await context.next(), stamp);
  if (!edgeHit) storeVisitorCache(context.request, response, sha, context.waitUntil?.bind(context));
  const ua = context.request.headers.get('user-agent');
  const bot = crawlerName(ua);
  const path = landingPath(url.pathname);
  const bench = Boolean(context.request.headers.get('x-zo-bench')) || (ua ?? '').startsWith('zo-');
  const priceLanding = url.pathname.startsWith('/price') && url.pathname !== '/price-check';
  const counted = priceLanding || url.pathname === '/cards' || url.pathname === '/seats' || url.pathname.startsWith('/seats/') || url.pathname === '/domains' || url.pathname === '/domains.md' || url.pathname === '/postage' || url.pathname === '/postage.md' || url.pathname.startsWith('/changes') || url.pathname.startsWith('/q/') || url.pathname === '/api' || url.pathname.startsWith('/api/') || path === '/promos' || path === '/deals' || path === '/rules';
  const ref = counted ? referrerClass(context.request.headers.get('referer')) : undefined;
  const dataFile = url.pathname === '/data/prices.json';
  if (bot || ref || dataFile || (path && !bench)) {
    const cookie = context.request.headers.get('cookie');
    context.waitUntil((async () => {
      if (bot) await noteCrawler(context.env, bot);
      if (ref) {
        const subject = await landingSubject(cookie);
        if (subject) await notePriceLanding(context.env, ref, subject, path);
      }
      if (path && !bench) await notePathHit(context.env, path, bot ? 'crawler' : 'human', bot ?? ref ?? 'direct');
      if (dataFile) {
        const named = crawlerName(ua);
        if (named) await noteDataFetch(context.env, 'crawler', named);
        else if (isCrawler(ua)) await noteDataFetch(context.env, 'crawler', 'other');
        else await noteDataFetch(context.env, 'human', (await landingSubject(cookie)) ?? 'anon');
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
