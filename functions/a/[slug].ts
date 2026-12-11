import { isFollowupSlug, renderAnswerHtml, renderAnswerMarkdown, renderCitedHtml, renderCitedMarkdown } from '../../shared/publicPage';
import { retailAsk, retailDocument, retailFactBySlug, retailTwinMap } from '../../shared/retailDeals';
import { returnAsk, returnDocument } from '../../shared/holidayReturns';
import { costNowBySlug } from '../../shared/costNow';
import { listRetailQueries, loadPublicAnswer } from '../../server/publicAnswer';
import type { Env } from '../../server/util';

type AssetEnv = Env & { ASSETS?: { fetch: (input: Request) => Promise<Response> } };

const NOT_FOUND_HTML = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>zo</title><meta name="robots" content="noindex"></head><body><p>That answer is not published yet.</p></body></html>`;
const NOT_FOUND_MD = 'That answer is not published yet.\n';

let twinCache: Promise<Map<string, string>> | undefined;

async function twinTarget(env: AssetEnv, slug: string): Promise<string | undefined> {
  if (!twinCache) twinCache = listRetailQueries(env).then((rows) => retailTwinMap(rows));
  try {
    const target = (await twinCache).get(slug);
    return target && target !== slug ? target : undefined;
  } catch {
    twinCache = undefined;
    return undefined;
  }
}

/** The published answer. HTML is the same document for every user agent. `/a/{slug}.md` is markdown for everyone. */
export const onRequestGet: PagesFunction<AssetEnv> = async ({ params, env, request }) => {
  const raw = String(params.slug ?? '').toLowerCase();
  const markdown = raw.endsWith('.md');
  const slug = markdown ? raw.slice(0, -3) : raw;
  const target = await twinTarget(env, slug);
  if (target) {
    const dest = new URL(request.url);
    dest.pathname = `/a/${target}${markdown ? '.md' : ''}`;
    dest.search = '';
    return new Response(null, {
      status: 301,
      headers: { location: dest.toString(), 'cache-control': 'public, max-age=300' },
    });
  }
  const page = await loadPublicAnswer(env, slug).catch(() => undefined);
  const cited = (page && retailAsk(page.query) ? retailDocument(page.query) : undefined)
    ?? (page && returnAsk(page.query) ? returnDocument(page.query) : undefined)
    ?? retailFactBySlug(slug)
    ?? costNowBySlug(slug);
  const citedPage = cited ? { ...cited, slug } : undefined;
  if (markdown) {
    if (citedPage) {
      return new Response(renderCitedMarkdown(citedPage), {
        headers: { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'public, max-age=300' },
      });
    }
    if (!page) {
      return new Response(NOT_FOUND_MD, {
        status: 404,
        headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
      });
    }
    return new Response(renderAnswerMarkdown(page), {
      headers: { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'public, max-age=300' },
    });
  }
  const origin = new URL(request.url).origin;
  if (citedPage) {
    return new Response(renderCitedHtml(citedPage, origin), {
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'public, max-age=300',
        'x-robots-tag': 'index, follow',
      },
    });
  }
  if (!page) {
    return new Response(NOT_FOUND_HTML, {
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
