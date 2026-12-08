import { isFollowupSlug, renderAnswerHtml } from '../../shared/publicPage';
import { loadPublicAnswer } from '../../server/publicAnswer';
import type { Env } from '../../server/util';

const NOT_FOUND = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>zo</title><meta name="robots" content="noindex"></head><body><p>That answer is not published yet.</p></body></html>`;

/** The published answer, for every user-agent. A browser and a crawler get the same HTML. */
export const onRequestGet: PagesFunction<Env> = async ({ params, env, request }) => {
  const slug = String(params.slug ?? '').toLowerCase();
  const page = await loadPublicAnswer(env, slug).catch(() => undefined);
  const origin = new URL(request.url).origin;
  if (!page) {
    return new Response(NOT_FOUND, {
      status: 404,
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
    });
  }
  return new Response(renderAnswerHtml(page, origin), {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=300',
      'x-robots-tag': isFollowupSlug(slug) ? 'noindex, follow' : 'index, follow',
    },
  });
};
