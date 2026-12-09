import { billingViews, planSentence, splitViews, trapSlug, type BillingView } from '../../shared/pricePage';
import { listPricePages } from '../../server/pricePages';
import type { Env } from '../../server/util';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function trapsFor(env: Env): Promise<BillingView[]> {
  return listPricePages(env).then((pages) => splitViews(billingViews(pages)));
}

function page(origin: string, views: BillingView[]): Response {
  const rows = views.map((view) => {
    const slug = trapSlug(view);
    return `<article>
  <p>${escapeHtml(planSentence(view))}</p>
  <p class="src"><a href="${origin}/traps/${escapeHtml(slug)}">permalink</a> · <a href="${escapeHtml(view.vendorUrl)}">vendor page</a></p>
</article>`;
  }).join('\n');
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Price traps</title>
<link rel="canonical" href="${origin}/traps">
<meta name="description" content="Promo, first-year, struck, and fee figures stated on the vendor page, beside the plan price.">
<style>
  body { margin: 0; background: #f6f5f2; color: #1c1b19; font: 16px/1.45 ui-sans-serif, system-ui, sans-serif; }
  main { max-width: 720px; margin: 0 auto; padding: 32px 20px 64px; }
  h1 { font-size: 22px; font-weight: 600; margin: 0 0 8px; }
  .lead { margin: 0 0 28px; color: #6b6862; }
  article { margin: 0 0 22px; }
  p { margin: 0 0 4px; }
  a { color: inherit; }
  .src { font-size: 13px; color: #6b6862; }
  .foot { margin-top: 32px; font-size: 13px; color: #6b6862; }
</style>
</head>
<body>
<main>
  <h1>Price traps</h1>
  <p class="lead">One sentence per plan. The figures are the ones on the vendor page.</p>
  ${rows}
  <p class="foot"><a href="/price">Prices</a> · <a href="/changes">Price changes</a></p>
</main>
</body>
</html>`;
  return new Response(html, {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=600' },
  });
}

function one(origin: string, view: BillingView): Response {
  const slug = trapSlug(view);
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(view.product)} ${escapeHtml(view.plan)}</title>
<link rel="canonical" href="${origin}/traps/${escapeHtml(slug)}">
<meta name="description" content="${escapeHtml(planSentence(view))}">
<style>
  body { margin: 0; background: #f6f5f2; color: #1c1b19; font: 17px/1.45 ui-sans-serif, system-ui, sans-serif; }
  main { max-width: 720px; margin: 0 auto; padding: 48px 20px; }
  p { margin: 0 0 12px; }
  a { color: inherit; }
  .src { font-size: 13px; color: #6b6862; }
</style>
</head>
<body>
<main>
  <p>${escapeHtml(planSentence(view))}</p>
  <p class="src"><a href="${escapeHtml(view.vendorUrl)}">vendor page</a></p>
  <p class="src"><a href="/traps">All traps</a></p>
</main>
</body>
</html>`;
  return new Response(html, {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=600' },
  });
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env, params }) => {
  const origin = new URL(request.url).origin;
  const raw = params.path;
  const path = Array.isArray(raw) ? raw.join('/') : typeof raw === 'string' ? raw : '';
  const views = await trapsFor(env);
  if (!path) return page(origin, views);
  const view = views.find((item) => trapSlug(item) === path);
  if (!view) return new Response('Not found', { status: 404, headers: { 'cache-control': 'public, max-age=300' } });
  return one(origin, view);
};
