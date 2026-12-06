import { heroLine, priceJsonLd, priceMarkdown, pricePhrase, checkedLabel } from '../../shared/pricePage';
import { isGonePrice, listPricePages, loadPricePage } from '../../server/pricePages';
import type { Env } from '../../server/util';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env, params }) => {
  const origin = new URL(request.url).origin;
  const raw = params.path;
  const path = Array.isArray(raw) ? raw.join('/') : typeof raw === 'string' ? raw : '';
  if (!path) return index(origin, env);
  const markdown = path.endsWith('.md');
  const slug = (markdown ? path.slice(0, -3) : path).toLowerCase();
  const page = await loadPricePage(env, slug);
  if (!page) {
    const gone = await isGonePrice(env, slug);
    return new Response(gone ? 'Gone' : 'Not found', {
      status: gone ? 410 : 404,
      headers: { 'cache-control': 'public, max-age=300', 'x-robots-tag': 'noindex' },
    });
  }
  if (markdown) {
    return new Response(priceMarkdown(page), {
      headers: { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'public, max-age=600' },
    });
  }
  const line = `${escapeHtml(page.product)} ${escapeHtml(page.plan)}: ${escapeHtml(pricePhrase(page))} — <a href="${escapeHtml(page.vendorUrl)}">vendor page</a>, checked ${escapeHtml(checkedLabel(page.checked))}`;
  const title = `${page.product} ${page.plan}`;
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(heroLine(page))}">
<link rel="canonical" href="${origin}/price/${escapeHtml(page.slug)}">
<script type="application/ld+json">${priceJsonLd(page)}</script>
<style>
  body { margin: 0; background: #f6f5f2; color: #1c1b19; font: 17px/1.45 ui-sans-serif, system-ui, sans-serif; }
  main { max-width: 720px; margin: 0 auto; padding: 48px 20px; }
  p { margin: 0; }
  a { color: inherit; }
</style>
</head>
<body>
<main>
  <p>${line}</p>
</main>
</body>
</html>`;
  return new Response(html, {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=600' },
  });
};

async function index(origin: string, env: Env): Promise<Response> {
  const pages = await listPricePages(env);
  const rows = pages.map((page) => `<li><a href="${origin}/price/${escapeHtml(page.slug)}">${escapeHtml(page.product)} ${escapeHtml(page.plan)}</a></li>`).join('\n');
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Prices</title>
<link rel="canonical" href="${origin}/price">
<style>
  body { margin: 0; background: #f6f5f2; color: #1c1b19; font: 15px/1.45 ui-sans-serif, system-ui, sans-serif; }
  main { max-width: 720px; margin: 0 auto; padding: 32px 20px 64px; }
  a { color: inherit; }
</style>
</head>
<body>
<main>
  <h1>Prices</h1>
  <ul>${rows}</ul>
</main>
</body>
</html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=600' } });
}
