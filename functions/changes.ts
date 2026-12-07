import { changeLine, listPriceChanges } from '../server/priceChanges';
import type { Env } from '../server/util';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const origin = new URL(request.url).origin;
  const changes = await listPriceChanges(env);
  const rows = changes.map((change) => `<article>
  <p>${escapeHtml(changeLine(change))}</p>
  <p class="src"><a href="${escapeHtml(change.vendorUrl)}">vendor page</a> · <a href="${escapeHtml(change.archiveUrl)}">archived page, ${escapeHtml(change.archiveDay)}</a></p>
</article>`).join('\n');
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Price changes</title>
<link rel="canonical" href="${origin}/changes">
<meta name="description" content="Vendor prices that moved. The old figure is an archived page. The new figure is the vendor page.">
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
  <h1>Price changes</h1>
  <p class="lead">Old figure from an archived page. New figure from the vendor page. Detected ${changes[0] ? escapeHtml(changes[0].detected) : ''}.</p>
  ${rows}
  <p class="foot"><a href="/price">Prices</a> · <a href="/data">Price data</a></p>
</main>
</body>
</html>`;
  return new Response(html, {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=600' },
  });
};
