import { pricesDocument } from '../../shared/dataPage';
import { listPricePages } from '../../server/pricePages';
import type { Env } from '../../server/util';

export const onRequestGet: PagesFunction<Env> = async ({ params, env }) => {
  const raw = params.path;
  const path = Array.isArray(raw) ? raw.join('/') : typeof raw === 'string' ? raw : '';
  if (path !== 'prices.json') return new Response('Not found', { status: 404, headers: { 'cache-control': 'public, max-age=60' } });
  const pages = await listPricePages(env);
  return new Response(JSON.stringify(pricesDocument(pages)), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
};
