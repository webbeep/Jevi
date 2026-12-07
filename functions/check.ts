import { checkPageHtml } from '../shared/checkPage';
import { listPricePages } from '../server/pricePages';
import type { Env } from '../server/util';

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const sent = new URL(request.url).searchParams.get('sent') === '1';
  const pages = await listPricePages(env);
  return new Response(checkPageHtml(pages, sent), {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' },
  });
};
