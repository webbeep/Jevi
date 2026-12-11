import { howCard, howGap, renderHowCard, renderHowGap, renderHowIndex } from '../../server/howPage';
import type { Env } from '../../server/util';

function slugOf(path: string | string[] | undefined): string {
  return (Array.isArray(path) ? path.join('/') : typeof path === 'string' ? path : '').toLowerCase();
}

/** The stored how card, the index, or a plain line when that product and verb are not stored. */
export const onRequestGet: PagesFunction<Env> = async ({ params, request }) => {
  const slug = slugOf(params.path);
  const origin = new URL(request.url).origin;
  if (!slug) {
    return new Response(renderHowIndex(origin), {
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' },
    });
  }
  const card = howCard(slug);
  if (card) {
    return new Response(renderHowCard(card, `${origin}/how/${slug}`), {
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=600' },
    });
  }
  if (howGap(slug)) {
    return new Response(renderHowGap(`${origin}/how/${slug}`), {
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300', 'x-robots-tag': 'noindex' },
    });
  }
  return new Response('Not found', { status: 404, headers: { 'cache-control': 'public, max-age=300', 'x-robots-tag': 'noindex' } });
};
