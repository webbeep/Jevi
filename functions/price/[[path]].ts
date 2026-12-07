import { basisLines, billingViews, heroLine, priceJsonLd, priceMarkdown, pricePhrase, checkedLabel } from '../../shared/pricePage';
import { plainVendorUrl, vendorClickScript, vendorHost } from '../../shared/vendorLink';
import { isGonePrice, listPricePages, loadPricePage } from '../../server/pricePages';
import { vendorsNamed } from '../../server/vendorCatalog';
import type { Env } from '../../server/util';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** A quiet vendor link under the price. It is not part of the answer sentence. */
function cancelLink(product: string): string {
  const id = vendorsNamed(product)[0]?.id;
  if (!id) return '';
  return `<a href="/cancel/${escapeHtml(id)}">How to cancel</a> · `;
}

function vendorGo(slug: string, vendorUrl: string): string {
  const href = plainVendorUrl(vendorUrl);
  const host = vendorHost(vendorUrl);
  if (!href || !host) return '';
  return `<p class="go"><a id="go-vendor" href="${escapeHtml(href)}" rel="nofollow noopener" target="_blank">Go to vendor</a></p>${vendorClickScript(slug, host)}`;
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
  const pages = await listPricePages(env);
  const view = billingViews(pages).find((item) => item.slugs.includes(page.slug));
  const fields = (view ? basisLines(view) : [pricePhrase(page)]).map((line) => `<p>${escapeHtml(line)}</p>`).join('\n  ');
  const line = `${fields}\n  <p><a href="${escapeHtml(page.vendorUrl)}">vendor page</a>, checked ${escapeHtml(checkedLabel(page.checked))}</p>`;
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
  p { margin: 0 0 8px; }
  a { color: inherit; }
  .go { margin-top: 28px; font-size: 13px; }
  .go a { color: #6b6862; }
  .foot { margin-top: 48px; font-size: 13px; color: #6b6862; }
</style>
</head>
<body>
<main>
  <p>${escapeHtml(page.product)} ${escapeHtml(page.plan)}</p>
  ${line}
  ${vendorGo(page.slug, page.vendorUrl)}
  <p class="foot">${cancelLink(page.product)}<a href="/data">Price data</a> · <a href="/check">Check a price</a></p>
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
  .foot { margin-top: 32px; font-size: 13px; color: #6b6862; }
</style>
</head>
<body>
<main>
  <h1>Prices</h1>
  <ul>${rows}</ul>
  <p class="foot"><a href="/data">Price data</a> · <a href="/check">Check a price</a></p>
</main>
</body>
</html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=600' } });
}
