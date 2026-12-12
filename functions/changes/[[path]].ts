import { headResponse } from '../../server/pageCache';
import { loadChangesDesk } from '../../server/deskLive';
import { changeLine, listPriceChanges } from '../../server/priceChanges';
import { figuresIn } from '../../shared/ground';
import { JAN_CHANGES, JAN_PAGE_LEAD, provenFigures, type JanChange } from '../../shared/jan2027';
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

function page(origin: string, changes: PriceChange[], intro: string, lines: string[]): Response {
  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: lines.map((line) => ({
      '@type': 'Question',
      name: line.slice(0, line.indexOf(':') > 0 ? line.indexOf(':') : 80),
      acceptedAnswer: { '@type': 'Answer', text: line },
    })),
  };
  const fresh = lines.map((line) => `<article><p>${escapeHtml(line)}</p></article>`).join('\n');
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
<meta name="description" content="${escapeHtml(intro)}">
<script type="application/ld+json">${JSON.stringify(faq).replace(/</g, '\\u003c')}</script>
<style>
  body { margin: 0; background: #f6f5f2; color: #1c1b19; font: 16px/1.45 ui-sans-serif, system-ui, sans-serif; }
  main { max-width: 720px; margin: 0 auto; padding: 32px 20px 64px; }
  h1 { font-size: 22px; font-weight: 600; margin: 0 0 8px; }
  h2 { font-size: 16px; font-weight: 600; margin: 28px 0 8px; }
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
  <p class="lead">${escapeHtml(intro)}</p>
  ${fresh}
  <h2>Vendor ledger</h2>
  <p class="lead">One sentence per change. The old figure is an archived page. The new figure is the vendor page.</p>
  ${rows}
  <p class="foot"><a href="/changes.md">Markdown</a> · <a href="/changes/feed.xml">RSS</a> · <a href="/changes/feed.json">JSON</a> · <a href="/changes/2027-01">January 2027 changes</a> · <a href="/2027">2027 changes</a> · <a href="/superseded">Superseded rules</a> · <a href="/postage">Postage</a> · <a href="/price">Prices</a> · <a href="/cards">Card fees</a> · <a href="/traps">Price traps</a></p>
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

function januaryArticle(change: JanChange): string {
  const id = `proof-${change.id}`;
  const shown = provenFigures(change);
  let linked = escapeHtml(change.detail);
  for (const figure of shown) {
    const safe = escapeHtml(figure);
    linked = linked.replace(safe, `<a href="#${id}">${safe}</a>`);
  }
  const hidden = figuresIn(change.detail).filter((figure) => !shown.some((item) => item.toLowerCase() === figure.toLowerCase()));
  for (const figure of hidden) linked = linked.replace(escapeHtml(figure), '');
  return `<article>
  <h2>${escapeHtml(change.name)}</h2>
  <p>${linked}</p>
  <blockquote id="${id}">${escapeHtml(change.quote)}</blockquote>
  <p class="src"><a href="${escapeHtml(change.url)}">${escapeHtml(change.url)}</a></p>
</article>`;
}

function january(origin: string, markdown: boolean): Response {
  if (markdown) {
    const body = `# January 2027 changes\n\n${JAN_PAGE_LEAD}\n\n${JAN_CHANGES.map((change) => `- ${change.detail}\n\n  > ${change.quote}`).join('\n\n')}\n`;
    return new Response(body, { headers: { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'public, max-age=600' } });
  }
  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: JAN_CHANGES.map((change) => ({
      '@type': 'Question',
      name: change.name,
      acceptedAnswer: { '@type': 'Answer', text: change.detail },
    })),
  };
  const articles = JAN_CHANGES.map((change) => januaryArticle(change)).join('\n');
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>January 2027 changes</title>
<link rel="canonical" href="${origin}/changes/2027-01">
<meta name="description" content="${escapeHtml(JAN_PAGE_LEAD)}">
<script type="application/ld+json">${JSON.stringify(faq).replace(/</g, '\\u003c')}</script>
<style>
  body { margin: 0; background: #f6f5f2; color: #1c1b19; font: 16px/1.45 ui-sans-serif, system-ui, sans-serif; }
  main { max-width: 720px; margin: 0 auto; padding: 32px 20px 64px; }
  h1 { font-size: 22px; font-weight: 600; margin: 0 0 8px; }
  h2 { font-size: 16px; font-weight: 600; margin: 0 0 4px; }
  .lead { margin: 0 0 28px; color: #6b6862; }
  article { margin: 0 0 22px; }
  p { margin: 0 0 4px; }
  blockquote { margin: 4px 0 0; color: #6b6862; font-size: 14px; }
  a { color: inherit; }
  .src { font-size: 13px; color: #6b6862; overflow-wrap: anywhere; }
  .foot { margin-top: 32px; font-size: 13px; color: #6b6862; }
</style>
</head>
<body>
<main>
  <h1>January 2027 changes</h1>
  <p class="lead">${escapeHtml(JAN_PAGE_LEAD)}</p>
  ${articles}
  <p class="foot"><a href="/changes/2027-01.md">Markdown</a> · <a href="/changes">72-hour changes</a> · <a href="/2027">2027 dollar changes</a> · <a href="/postage">Postage</a> · <a href="/api">API</a></p>
</main>
</body>
</html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=600' } });
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env, params }) => {
  const origin = new URL(request.url).origin;
  const raw = params.path;
  const path = Array.isArray(raw) ? raw.join('/') : typeof raw === 'string' ? raw : '';
  if (path === '2027-01') return january(origin, false);
  if (path === '2027-01.md') return january(origin, true);
  const changes = await listPriceChanges(env);
  if (!path) {
    const desk = await loadChangesDesk();
    return page(origin, changes, desk.intro, desk.lines);
  }
  if (path === 'feed.xml') return rss(origin, changes);
  if (path === 'feed.json') return jsonFeed(changes);
  const change = changes.find((item) => item.slug === path);
  if (!change) return new Response('Not found', { status: 404, headers: { 'cache-control': 'public, max-age=300' } });
  return one(origin, change);
};

export const onRequestHead: PagesFunction<Env> = async (context) => headResponse(await onRequestGet(context));
