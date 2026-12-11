import { billingViews, checkedLabel } from '../shared/pricePage';
import { displayPlan, seatPageLine, seatRuleFor, seatVendors } from '../shared/seatMath';
import { listSeatPricePages } from '../server/pricePages';
import { plainVendorUrl, vendorHost } from '../shared/vendorLink';
import type { Env } from '../server/util';
import type { BillingView } from '../shared/pricePage';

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

/** Yearly team cost from the seat rule the vendor page states. */
export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const origin = new URL(request.url).origin;
  const views = billingViews(await listSeatPricePages(env));
  const rows = views.flatMap((view) => {
    const line = seatPageLine(view);
    const rule = seatRuleFor(view.product, view.plan);
    if (!line || !rule) return [];
    const key = `${view.product}|${displayPlan(view)}`;
    return [{ key, line, view, rule }];
  });
  const seen = new Set<string>();
  const unique = rows.filter((row) => {
    if (seen.has(row.key)) return false;
    seen.add(row.key);
    return true;
  });
  const articles = unique.map((row) => `<article>
  <h2>${escapeHtml(`${row.view.product} ${displayPlan(row.view)}`)}</h2>
  <p>${escapeHtml(row.line)}</p>
  <p class="src">${vendorLink(row.view)} · checked ${escapeHtml(checkedLabel(row.view.checked))}</p>
</article>`).join('\n');
  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: unique.map((row) => ({
      '@type': 'Question',
      name: `What does ${row.view.product} ${displayPlan(row.view)} cost for a team?`,
      acceptedAnswer: { '@type': 'Answer', text: row.line },
    })),
  };
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Real team cost</title>
<link rel="canonical" href="${origin}/seats">
<meta name="description" content="Seat floors, blocks, and the yearly cost at 1, 6, 11, and 31 people, from the vendor page.">
<script type="application/ld+json">${JSON.stringify(faq).replace(/</g, '\\u003c')}</script>
<style>
  body { margin: 0; background: #f6f5f2; color: #1c1b19; font: 16px/1.45 ui-sans-serif, system-ui, sans-serif; }
  main { max-width: 720px; margin: 0 auto; padding: 32px 20px 64px; }
  h1 { font-size: 22px; font-weight: 600; margin: 0 0 8px; }
  h2 { font-size: 16px; font-weight: 600; margin: 0 0 4px; }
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
  <h1>Real team cost</h1>
  <p class="lead">The billed seat count is the one the vendor page states. The yearly cost uses that count and the yearly per-seat rate on the pricing page.</p>
  <p class="src">${seatVendors().map((vendor) => `<a href="/seats/${vendor.slug}">${escapeHtml(vendor.product)}</a>`).join(' · ')}</p>
  ${articles}
  <p class="foot"><a href="/price">Prices</a> · <a href="/cards">Card fees</a> · <a href="/llms.txt">llms.txt</a></p>
</main>
</body>
</html>`;
  return new Response(html, {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=600' },
  });
};
