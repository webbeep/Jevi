import { howCard, renderCancelGap } from '../../server/howPage';
import { VENDOR_PAGES } from '../../server/vendorCatalog';
import type { Env } from '../../server/util';

/** A stored cancel card lives on its how page. An empty page is not indexed. */
export const onRequestGet: PagesFunction<Env> = async ({ params, request }) => {
  const raw = params.path;
  const slug = (Array.isArray(raw) ? raw.join('/') : typeof raw === 'string' ? raw : '').toLowerCase();
  const vendor = VENDOR_PAGES.find((item) => item.id === slug);
  if (!vendor) {
    return new Response('Not found', { status: 404, headers: { 'cache-control': 'public, max-age=300', 'x-robots-tag': 'noindex' } });
  }
  const origin = new URL(request.url).origin;
  if (howCard(`${vendor.id}-cancel`)) {
    return Response.redirect(`${origin}/how/${vendor.id}-cancel`, 301);
  }
  return new Response(renderCancelGap(), {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=300',
      'x-robots-tag': 'noindex',
    },
  });
};
