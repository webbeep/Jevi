import { headResponse } from '../../server/pageCache';
import { dataPageHtml, pricesDocument } from '../../shared/dataPage';
import { listPricePages } from '../../server/pricePages';
import type { Env } from '../../server/util';

/** /data and /data/prices.json. An empty path is the page; the file route would otherwise claim it. */
export const onRequestGet: PagesFunction<Env> = async ({ request, params, env }) => {
  const raw = params.path;
  const path = Array.isArray(raw) ? raw.join('/') : typeof raw === 'string' ? raw : '';
  const pages = (await listPricePages(env)).filter((page) => !page.card?.unpriced);
  if (!path) {
    const sent = new URL(request.url).searchParams.get('sent') === '1';
    return new Response(dataPageHtml(pages, sent), {
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' },
    });
  }
  if (path !== 'prices.json') return new Response('Not found', { status: 404, headers: { 'cache-control': 'public, max-age=60' } });
  return new Response(JSON.stringify(pricesDocument(pages)), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
};

export const onRequestHead: PagesFunction<Env> = async (context) => headResponse(await onRequestGet(context));
