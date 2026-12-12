import { FUEL_PAGE, HOLIDAY_NEWS, HOLIDAY_PAGE, JANUARY_PAGE, postagePageLines, PRICE_INDEX, REGULAR_PAGE } from '../shared/postage';
import { plainVendorUrl } from '../shared/vendorLink';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Retail holiday and regular prices from the two Notice 123 lists. */
export const onRequestGet: PagesFunction = async ({ request }) => {
  const origin = new URL(request.url).origin;
  const lines = postagePageLines();
  const holidayHref = plainVendorUrl(HOLIDAY_PAGE) ?? HOLIDAY_PAGE;
  const regularHref = plainVendorUrl(REGULAR_PAGE) ?? REGULAR_PAGE;
  const newsHref = plainVendorUrl(HOLIDAY_NEWS) ?? HOLIDAY_NEWS;
  const januaryHref = plainVendorUrl(JANUARY_PAGE) ?? JANUARY_PAGE;
  const fuelHref = plainVendorUrl(FUEL_PAGE) ?? FUEL_PAGE;
  const indexHref = plainVendorUrl(PRICE_INDEX) ?? PRICE_INDEX;
  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: lines.map((line) => ({
      '@type': 'Question',
      name: line.slice(0, line.indexOf(':') > 0 ? line.indexOf(':') : 80),
      acceptedAnswer: { '@type': 'Answer', text: line },
    })),
  };
  const articles = lines.map((line) => `<article><p>${escapeHtml(line)}</p></article>`).join('\n');
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Postage</title>
<link rel="canonical" href="${origin}/postage">
<meta name="description" content="Retail and commercial Notice 123 prices, and the January 17, 2027 retail base.">
<script type="application/ld+json">${JSON.stringify(faq).replace(/</g, '\\u003c')}</script>
<style>
  body { margin: 0; background: #f6f5f2; color: #1c1b19; font: 16px/1.45 ui-sans-serif, system-ui, sans-serif; }
  main { max-width: 720px; margin: 0 auto; padding: 32px 20px 64px; }
  h1 { font-size: 22px; font-weight: 600; margin: 0 0 8px; }
  article { margin: 0 0 16px; }
  p { margin: 0; }
  a { color: inherit; }
  .lead, .foot { font-size: 14px; color: #6b6862; }
  .lead { margin: 0 0 24px; }
  .foot { margin-top: 32px; }
</style>
</head>
<body>
<main>
  <h1>Postage</h1>
  <p class="lead">Retail and commercial prices from Notice 123. The holiday price is the October 4, 2026 list, in effect from 12 a.m. CT that day until 12 a.m. CT on January 17, 2027. The regular price is the July 12, 2026 list. Starting January 17, 2027, the retail base is the Federal Register figure. The 11.00% fuel surcharge is separate. An all-in is computed and is not a posted price. Postal Explorer still marks the January 2027 price file Proposed. The July 12 list is not the January 17 price. Commercial is the commercial cell, not the retail cell.</p>
  ${articles}
  <p class="foot"><a href="${escapeHtml(holidayHref)}" rel="nofollow noopener" target="_blank">pe.usps.com</a> · <a href="${escapeHtml(regularHref)}" rel="nofollow noopener" target="_blank">July 12, 2026 list</a> · <a href="${escapeHtml(januaryHref)}" rel="nofollow noopener" target="_blank">Federal Register</a> · <a href="${escapeHtml(fuelHref)}" rel="nofollow noopener" target="_blank">Fuel surcharge</a> · <a href="${escapeHtml(indexHref)}" rel="nofollow noopener" target="_blank">Price-change index</a> · <a href="${escapeHtml(newsHref)}" rel="nofollow noopener" target="_blank">usps.com newsroom</a> · <a href="/2027">2027 changes</a> · <a href="/changes">72-hour changes</a> · <a href="/superseded">Superseded rules</a> · <a href="/ship-by">Holiday ship-by</a> · <a href="/postage.md">Markdown</a> · <a href="/llms.txt">llms.txt</a></p>
</main>
</body>
</html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=600' } });
};
