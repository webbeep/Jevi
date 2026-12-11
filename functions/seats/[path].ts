import { billingViews, checkedLabel } from '../../shared/pricePage';
import { displayPlan, seatPageLine, seatRuleFor, seatVendorSlug, seatVendors } from '../../shared/seatMath';
import { listSeatPricePages } from '../../server/pricePages';
import { plainVendorUrl, vendorHost } from '../../shared/vendorLink';
import type { Env } from '../../server/util';
import type { BillingView } from '../../shared/pricePage';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function vendorLink(view: BillingView): string {
  const href = plainVendorUrl(view.vendorUrl);
  const host = href ? vendorHost(view.vendorUrl) : undefined;
  if (!href || !host) return '';
  return `<a href="${escapeHtml(href)}" rel="nofollow noopener" target="_blank">${escapeHtml(host)}</a>`;
}

/** One vendor's seat rules. The markdown mirror uses the same sentences. */
export const onRequestGet: PagesFunction<Env> = async ({ request, env, params }) => {
  const origin = new URL(request.url).origin;
  const raw = params.path;
  const path = Array.isArray(raw) ? raw.join('/') : typeof raw === 'string' ? raw : '';
  const markdown = path.endsWith('.md');
  const slug = (markdown ? path.slice(0, -3) : path).toLowerCase();
  const vendor = seatVendors().find((item) => item.slug === slug);
  if (!vendor || !/^[a-z0-9-]{2,40}$/.test(slug)) {
    return new Response('Not found', { status: 404, headers: { 'cache-control': 'public, max-age=300', 'x-robots-tag': 'noindex' } });
  }
  const views = billingViews(await listSeatPricePages(env)).filter((view) => seatVendorSlug(view.product) === slug);
  const seen = new Set<string>();
  const rows = views.flatMap((view) => {
    const line = seatPageLine(view);
    const rule = seatRuleFor(view.product, view.plan);
    const key = `${view.product}|${displayPlan(view)}`;
    if (!line || !rule || seen.has(key)) return [];
    seen.add(key);
    return [{ line, view }];
  });
  if (!rows.length) {
    return new Response('Not found', { status: 404, headers: { 'cache-control': 'public, max-age=300', 'x-robots-tag': 'noindex' } });
  }
  if (markdown) {
    const body = `# ${vendor.product} team cost\n\n${rows.map((row) => `${row.line}\n`).join('\n')}`;
    return new Response(body, { headers: { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'public, max-age=600' } });
  }
  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: rows.map((row) => ({
      '@type': 'Question',
      name: `What does ${row.view.product} ${displayPlan(row.view)} cost for a team?`,
      acceptedAnswer: { '@type': 'Answer', text: row.line },
    })),
  };
  const articles = rows.map((row) => `<article>
  <h2>${escapeHtml(`${row.view.product} ${displayPlan(row.view)}`)}</h2>
  <p>${escapeHtml(row.line)}</p>
  <p class="src">${vendorLink(row.view)} · checked ${escapeHtml(checkedLabel(row.view.checked))}</p>
</article>`).join('\n');
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(`${vendor.product} team cost`)}</title>
<link rel="canonical" href="${origin}/seats/${slug}">
<meta name="description" content="${escapeHtml(rows[0]?.line ?? `${vendor.product} team cost`)}">
<script type="application/ld+json">${JSON.stringify(faq).replace(/</g, '\\u003c')}</script>
<style>
  body { margin: 0; background: #f6f5f2; color: #1c1b19; font: 16px/1.45 ui-sans-serif, system-ui, sans-serif; }
  main { max-width: 720px; margin: 0 auto; padding: 32px 20px 64px; }
  h1 { font-size: 22px; font-weight: 600; margin: 0 0 8px; }
  h2 { font-size: 16px; font-weight: 600; margin: 0 0 4px; }
  article { margin: 0 0 22px; }
  p { margin: 0 0 4px; }
  a { color: inherit; }
  .src, .foot { font-size: 13px; color: #6b6862; }
  .foot { margin-top: 32px; }
</style>
</head>
<body>
<main>
  <h1>${escapeHtml(`${vendor.product} team cost`)}</h1>
  ${articles}
  <p class="foot"><a href="/seats">Team cost</a> · <a href="/seats/${slug}.md">Markdown</a> · <a href="/llms.txt">llms.txt</a></p>
</main>
</body>
</html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=600' } });
};
