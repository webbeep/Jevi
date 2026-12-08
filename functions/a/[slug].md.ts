import { renderAnswerMarkdown } from '../../shared/publicPage';
import { loadPublicAnswer } from '../../server/publicAnswer';
import type { Env } from '../../server/util';

const NOT_FOUND = 'That answer is not published yet.\n';

/** The same sentences as /a/{slug}, as markdown. */
export const onRequestGet: PagesFunction<Env> = async ({ params, env }) => {
  const slug = String(params.slug ?? '').toLowerCase();
  const page = await loadPublicAnswer(env, slug).catch(() => undefined);
  if (!page) {
    return new Response(NOT_FOUND, {
      status: 404,
      headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
    });
  }
  return new Response(renderAnswerMarkdown(page), {
    headers: { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'public, max-age=300' },
  });
};
