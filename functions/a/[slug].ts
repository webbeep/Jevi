import { isFollowupSlug, renderAnswerHtml, renderAnswerMarkdown } from '../../shared/publicPage';
import { loadPublicAnswer } from '../../server/publicAnswer';
import type { Env } from '../../server/util';

const NOT_FOUND_HTML = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>zo</title><meta name="robots" content="noindex"></head><body><p>That answer is not published yet.</p></body></html>`;
const NOT_FOUND_MD = 'That answer is not published yet.\n';

/** The published answer, for every user-agent. `/a/{slug}.md` is the same sentences. */
export const onRequestGet: PagesFunction<Env> = async ({ params, env, request }) => {
  const raw = String(params.slug ?? '').toLowerCase();
  const markdown = raw.endsWith('.md');
  const slug = markdown ? raw.slice(0, -3) : raw;
  const page = await loadPublicAnswer(env, slug).catch(() => undefined);
  const origin = new URL(request.url).origin;
  if (!page) {
    return new Response(markdown ? NOT_FOUND_MD : NOT_FOUND_HTML, {
      status: 404,
      headers: {
        'content-type': markdown ? 'text/plain; charset=utf-8' : 'text/html; charset=utf-8',
        'cache-control': 'no-store',
      },
    });
  }
  if (markdown) {
    return new Response(renderAnswerMarkdown(page), {
      headers: { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'public, max-age=300' },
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
