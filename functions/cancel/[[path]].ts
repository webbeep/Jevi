import { howCard, renderHowCard, renderHowGap } from '../../server/howPage';
import { VENDOR_PAGES } from '../../server/vendorCatalog';
import type { Env } from '../../server/util';

/** The stored cancel card for this product, or a line that the steps are not stored. */
export const onRequestGet: PagesFunction<Env> = async ({ params, request }) => {
  const raw = params.path;
  const slug = (Array.isArray(raw) ? raw.join('/') : typeof raw === 'string' ? raw : '').toLowerCase();
  const vendor = VENDOR_PAGES.find((item) => item.id === slug);
  if (!vendor) {
    return new Response('Not found', { status: 404, headers: { 'cache-control': 'public, max-age=300', 'x-robots-tag': 'noindex' } });
  }
  const origin = new URL(request.url).origin;
  const canonical = `${origin}/cancel/${vendor.id}`;
  const card = howCard(`${vendor.id}-cancel`);
  const html = card ? renderHowCard(card, canonical) : renderHowGap(canonical);
  return new Response(html, {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=600' },
  });
};
