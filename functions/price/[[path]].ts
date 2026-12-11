import { billingViews, planSentence, priceJsonLd, priceMarkdown, pricePhrase, checkedLabel, type BillingView, type PricePage } from '../../shared/pricePage';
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

function vendorGo(slug: string, vendorUrl: string, issuer: boolean): string {
  const href = plainVendorUrl(vendorUrl);
  const host = vendorHost(vendorUrl);
  if (!href || !host) return '';
  const label = issuer ? 'Go to issuer' : 'Go to vendor';
  return `<p class="go"><a id="go-vendor" href="${escapeHtml(href)}" rel="nofollow noopener" target="_blank">${label}</a></p>${vendorClickScript(slug, host, issuer ? 'cards' : 'price')}`;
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
  const pages = await listPricePages(env);
  const view = billingViews(pages).find((item) => item.slugs.includes(page.slug));
  const sentence = view ? planSentence(view) : `${pricePhrase(page)}, checked ${checkedLabel(page.checked)}`;
  if (markdown) {
    const body = view
      ? `# ${view.product} ${view.plan}\n\n${sentence}\n\n${page.card ? 'Issuer' : 'Vendor'}: ${page.vendorUrl}\n`
      : priceMarkdown(page);
    return new Response(body, {
      headers: { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'public, max-age=600' },
    });
  }
  const line = page.card
    ? `<p>${escapeHtml(sentence)}</p>`
    : `<p>${escapeHtml(sentence)}</p>\n  <p><a href="${escapeHtml(page.vendorUrl)}">vendor page</a></p>`;
  const title = `${page.product} ${page.plan}`;
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(sentence)}">
<link rel="canonical" href="${origin}/price/${escapeHtml(page.slug)}">
<script type="application/ld+json">${priceJsonLd(view ?? viewFor(page))}</script>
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
  ${line}
  ${vendorGo(page.slug, page.vendorUrl, Boolean(page.card))}
  <p class="foot">${cancelLink(page.product)}<a href="/seats">Team cost</a> · <a href="/cards">Card fees</a> · <a href="/cards#foreign-transaction-fees">Foreign transaction fees</a> · <a href="/cards#purchase-intro-apr">Purchase intro APR</a> · <a href="/traps">Price traps</a> · <a href="/changes">Price changes</a> · <a href="/data">Price data</a> · <a href="/check">Check a price</a></p>
</main>
</body>
</html>`;
  return new Response(html, {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=600' },
  });
};

function viewFor(page: PricePage): BillingView {
  const annual = /\bannual\b/i.test(page.plan);
  return {
    product: page.product,
    plan: page.plan.replace(/\s+annual$/i, '').trim(),
    vendorUrl: page.vendorUrl,
    checked: page.checked,
    changed: page.changed,
    each: page.each,
    extra: page.extra,
    slugs: [page.slug],
    card: page.card,
    ...(page.period === 'month' && annual ? { yearlyPerMonth: page.amount } : {}),
    ...(page.period === 'month' && !annual ? { monthly: page.amount } : {}),
    ...(page.period === 'year' ? { yearlyTotal: page.amount } : {}),
    ...(page.period === 'once' ? { once: page.amount } : {}),
  };
}

async function index(origin: string, env: Env): Promise<Response> {
  const pages = await listPricePages(env);
  const rows = billingViews(pages).map((view) => `<li><a href="${origin}/price/${escapeHtml(view.slugs[0] ?? '')}">${escapeHtml(planSentence(view))}</a></li>`).join('\n');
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
  <p class="foot"><a href="/seats">Team cost</a> · <a href="/cards">Card fees</a> · <a href="/cards#foreign-transaction-fees">Foreign transaction fees</a> · <a href="/cards#purchase-intro-apr">Purchase intro APR</a> · <a href="/traps">Price traps</a> · <a href="/changes">Price changes</a> · <a href="/data">Price data</a> · <a href="/check">Check a price</a></p>
</main>
</body>
</html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=600' } });
}
