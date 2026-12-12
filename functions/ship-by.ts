import { SHIP_BY_PAGE, SHIP_BY_QUOTE, SHIP_BY_ROWS } from '../shared/shipBy';
import { plainVendorUrl } from '../shared/vendorLink';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Contiguous U.S. recommended send-by dates USPS states for Christmas delivery. */
export const onRequestGet: PagesFunction = async ({ request }) => {
  const origin = new URL(request.url).origin;
  const href = plainVendorUrl(SHIP_BY_PAGE) ?? SHIP_BY_PAGE;
  const rows = SHIP_BY_ROWS.map((row) => `<article><p>${escapeHtml(row.service)}: ${escapeHtml(row.date)}</p></article>`).join('\n');
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>USPS holiday ship-by</title>
<link rel="canonical" href="${origin}/ship-by">
<meta name="description" content="Recommended send-by dates USPS states for expected delivery before December 25 in the contiguous United States.">
<style>
  body { margin: 0; background: #f6f5f2; color: #1c1b19; font: 16px/1.45 ui-sans-serif, system-ui, sans-serif; }
  main { max-width: 720px; margin: 0 auto; padding: 32px 20px 64px; }
  h1 { font-size: 22px; font-weight: 600; margin: 0 0 8px; }
  article { margin: 0 0 16px; }
  p { margin: 0; }
  blockquote { margin: 24px 0; padding: 0 0 0 16px; border-left: 2px solid #d9d6d0; white-space: pre-wrap; }
  a { color: inherit; }
  .lead, .foot { font-size: 14px; color: #6b6862; }
  .lead { margin: 0 0 24px; }
  .foot { margin-top: 32px; }
</style>
</head>
<body>
<main>
  <h1>USPS holiday ship-by</h1>
  <p class="lead">Recommended send-by dates for expected delivery before December 25 in the contiguous United States. Actual delivery date may vary. Alaska, Hawaii, Puerto Rico, and U.S. territories are a separate table on the USPS page.</p>
  ${rows}
  <blockquote>${escapeHtml(SHIP_BY_QUOTE)}</blockquote>
  <p class="foot">Checked December 12, 2026. <a href="${escapeHtml(href)}" rel="nofollow noopener" target="_blank">usps.com</a> · <a href="/postage">Postage prices</a></p>
</main>
</body>
</html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=600' } });
};
