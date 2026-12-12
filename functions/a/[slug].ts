import { EDGE_CACHE, SHORT_CACHE, lookupHeaders, pageCacheHeaders } from '../../server/pageCache';
import { isFollowupSlug, renderAnswerHtml, renderAnswerMarkdown, renderCitedHtml, renderCitedMarkdown } from '../../shared/publicPage';
import { retailAsk, retailDocument, retailFactBySlug, retailTwinMap } from '../../shared/retailDeals';
import { loftieDocument, loftieReturnAsk, returnAsk, returnDocument } from '../../shared/holidayReturns';
import { costNowBySlug } from '../../shared/costNow';
import { blankPriceSentence, filledPriceCopy } from '../../shared/blankPrice';
import { listRetailQueries, loadPublicAnswer, type StoredAnswer } from '../../server/publicAnswer';
import { listPricePages } from '../../server/pricePages';
import { priceReply } from '../../server/priceAnswer';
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

/** A blank stored price is replaced with the /price sentence before HTML or markdown is sent. */
async function withStoredPrice(env: AssetEnv, page: StoredAnswer): Promise<StoredAnswer> {
  if (!blankPriceSentence(page.body) && !blankPriceSentence(page.description)) return page;
  const reply = priceReply(page.query, await listPricePages(env).catch(() => []));
  const filled = filledPriceCopy(page.body, page.description, reply?.caption);
  return filled ? { ...page, body: filled.body, description: filled.description } : page;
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
      headers: { location: dest.toString(), 'cache-control': SHORT_CACHE, 'cdn-cache-control': EDGE_CACHE },
    });
  }
  const loaded = await loadPublicAnswer(env, slug).catch(() => undefined);
  const page = loaded ? await withStoredPrice(env, loaded) : undefined;
  const cited = (page && loftieReturnAsk(page.query) ? loftieDocument(page.query) : undefined)
    ?? (page && retailAsk(page.query) ? retailDocument(page.query) : undefined)
    ?? (page && returnAsk(page.query) ? returnDocument(page.query) : undefined)
    ?? retailFactBySlug(slug)
    ?? costNowBySlug(slug);
  const citedPage = cited ? { ...cited, slug } : undefined;
  if (markdown) {
    if (citedPage) {
      return new Response(renderCitedMarkdown(citedPage), {
        headers: pageCacheHeaders('text/markdown; charset=utf-8'),
      });
    }
    if (!page) {
      return new Response(NOT_FOUND_MD, {
        status: 404,
        headers: lookupHeaders('text/plain; charset=utf-8'),
      });
    }
    return new Response(renderAnswerMarkdown(page), {
      headers: pageCacheHeaders('text/markdown; charset=utf-8'),
    });
  }
  const origin = new URL(request.url).origin;
  if (citedPage) {
    return new Response(renderCitedHtml(citedPage, origin), {
      headers: pageCacheHeaders('text/html; charset=utf-8', { 'x-robots-tag': 'index, follow' }),
    });
  }
  if (!page) {
    return new Response(NOT_FOUND_HTML, {
      status: 404,
      headers: lookupHeaders('text/html; charset=utf-8'),
    });
  }
  return new Response(renderAnswerHtml(page, origin), {
    headers: pageCacheHeaders('text/html; charset=utf-8', {
      'x-robots-tag': isFollowupSlug(slug) ? 'noindex, follow' : 'index, follow',
    }),
  });
};
