import { changeLine, listPriceChanges } from '../../server/priceChanges';
import type { PriceChange } from '../../shared/priceChange';
import type { Env } from '../../server/util';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function page(origin: string, changes: PriceChange[]): Response {
  const rows = changes.map((change) => `<article>
  <p>${escapeHtml(changeLine(change))}</p>
  <p class="src"><a href="${origin}/changes/${escapeHtml(change.slug)}">permalink</a> · <a href="${escapeHtml(change.vendorUrl)}">vendor page</a> · <a href="${escapeHtml(change.archiveUrl)}">archived page, ${escapeHtml(change.archiveDay)}</a></p>
</article>`).join('\n');
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Price changes</title>
<link rel="canonical" href="${origin}/changes">
<link rel="alternate" type="application/rss+xml" title="Price changes" href="${origin}/changes/feed.xml">
<meta name="description" content="Vendor prices, limits, and billing terms that moved. The old figure is an archived page. The new figure is the vendor page.">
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
  <p class="lead">One sentence per change. The old figure is an archived page. The new figure is the vendor page.</p>
  ${rows}
  <p class="foot"><a href="/changes/feed.xml">RSS</a> · <a href="/changes/feed.json">JSON</a> · <a href="/price">Prices</a> · <a href="/cards">Card fees</a> · <a href="/traps">Price traps</a></p>
</main>
</body>
</html>`;
  return new Response(html, {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=600' },
  });
}

function one(origin: string, change: PriceChange): Response {
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(change.product)} ${escapeHtml(change.plan)}</title>
<link rel="canonical" href="${origin}/changes/${escapeHtml(change.slug)}">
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
  <p>${escapeHtml(changeLine(change))}</p>
  <p class="src"><a href="${escapeHtml(change.vendorUrl)}">vendor page</a> · <a href="${escapeHtml(change.archiveUrl)}">archived page, ${escapeHtml(change.archiveDay)}</a></p>
  <p class="src"><a href="/changes">All changes</a> · <a href="/cards">Card fees</a></p>
</main>
</body>
</html>`;
  return new Response(html, {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=600' },
  });
}

function rss(origin: string, changes: PriceChange[]): Response {
  const items = changes.map((change) => `  <item>
    <title>${escapeXml(changeLine(change))}</title>
    <link>${origin}/changes/${escapeXml(change.slug)}</link>
    <guid>${origin}/changes/${escapeXml(change.slug)}</guid>
    <pubDate>${escapeXml(change.detected)}</pubDate>
    <description>${escapeXml(changeLine(change))} Vendor: ${escapeXml(change.vendorUrl)} Archive: ${escapeXml(change.archiveUrl)}</description>
  </item>`).join('\n');
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
  <title>Price changes</title>
  <link>${origin}/changes</link>
  <description>Vendor prices, limits, and billing terms that moved.</description>
${items}
</channel>
</rss>
`;
  return new Response(body, {
    headers: { 'content-type': 'application/rss+xml; charset=utf-8', 'cache-control': 'public, max-age=600' },
  });
}

function jsonFeed(changes: PriceChange[]): Response {
  const body = changes.map((change) => ({
    detected: change.detected,
    kind: change.kind,
    product: change.product,
    plan: change.plan,
    sentence: changeLine(change),
    vendorUrl: change.vendorUrl,
    archiveUrl: change.archiveUrl,
    archiveDay: change.archiveDay,
  }));
  return new Response(JSON.stringify(body), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=600' },
  });
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env, params }) => {
  const origin = new URL(request.url).origin;
  const raw = params.path;
  const path = Array.isArray(raw) ? raw.join('/') : typeof raw === 'string' ? raw : '';
  const changes = await listPriceChanges(env);
  if (!path) return page(origin, changes);
  if (path === 'feed.xml') return rss(origin, changes);
  if (path === 'feed.json') return jsonFeed(changes);
  const change = changes.find((item) => item.slug === path);
  if (!change) return new Response('Not found', { status: 404, headers: { 'cache-control': 'public, max-age=300' } });
  return one(origin, change);
};
