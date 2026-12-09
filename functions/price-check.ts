import { listPricePages } from '../server/pricePages';
import { priceReply } from '../server/priceAnswer';
import { fetchPricingPage, logPriceCheck } from '../server/priceCheck';
import type { Env } from '../server/util';
import {
  brandFromHost,
  canonicalJsonLd,
  canonicalLines,
  canonicalLlms,
  storedBrandLines,
} from '../shared/priceCheck';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const STYLE = `
  body { margin: 0; background: #f6f5f2; color: #1c1b19; font: 16px/1.45 ui-sans-serif, system-ui, sans-serif; }
  main { max-width: 720px; margin: 0 auto; padding: 32px 20px 64px; }
  h1 { font-size: 22px; font-weight: 600; margin: 0 0 8px; }
  h2 { font-size: 16px; font-weight: 600; margin: 28px 0 8px; }
  article { margin: 0 0 16px; }
  p { margin: 0; }
  a { color: inherit; }
  form { margin: 0 0 24px; }
  label { display: block; font-size: 14px; margin: 0 0 8px; }
  input { width: 100%; box-sizing: border-box; font: inherit; padding: 8px; }
  button { margin-top: 8px; font: inherit; padding: 8px 12px; }
  pre { white-space: pre-wrap; font: 14px/1.45 ui-monospace, monospace; margin: 0 0 16px; }
  .lead, .foot, .note { font-size: 14px; color: #6b6862; }
  .lead { margin: 0 0 24px; }
  .foot { margin-top: 32px; }
`;

function shell(origin: string, body: string, jsonLd?: string): string {
  const ld = jsonLd ? `<script type="application/ld+json">${jsonLd.replace(/</g, '\\u003c')}</script>` : '';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Price check</title>
<link rel="canonical" href="${origin}/price-check">
<meta name="description" content="Paste a public pricing page. Plan names and prices as read, with the date.">
${ld}
<style>${STYLE}</style>
</head>
<body>
<main>
  <h1>Price check</h1>
  <p class="lead">Paste a public pricing page. Plan names and prices as read, with the date.</p>
  <form method="post" action="/price-check">
    <label for="url">Pricing page</label>
    <input id="url" name="url" type="url" inputmode="url" autocomplete="off" required>
    <button type="submit">Read prices</button>
  </form>
  ${body}
  <p class="foot"><a href="/price-changes">Plan price changes</a></p>
</main>
</body>
</html>`;
}

function zoAnswer(host: string, brand: string, pages: Awaited<ReturnType<typeof listPricePages>>): string[] {
  const stored = storedBrandLines(host);
  const reply = priceReply(`${brand} price`, pages);
  const caption = reply?.caption ?? '';
  const lines = caption && !stored.includes(caption) ? [...stored, caption] : stored;
  return lines.length ? lines : ['No stored price.'];
}

function answerBlock(host: string, brand: string, pages: Awaited<ReturnType<typeof listPricePages>>): string {
  const lines = zoAnswer(host, brand, pages).map((line) => `<p>${escapeHtml(line)}</p>`).join('');
  return `<h2>${escapeHtml(brand)} price</h2>${lines}`;
}

/** The form. The result of a check is not cached. */
export const onRequestGet: PagesFunction<Env> = async ({ request }) => {
  const origin = new URL(request.url).origin;
  const html = shell(origin, '');
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=600' } });
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const origin = new URL(request.url).origin;
  const form = await request.formData().catch(() => undefined);
  const raw = String(form?.get('url') ?? '');
  const checked = new Date().toISOString().slice(0, 10);
  const result = await fetchPricingPage(request, raw);
  const headers = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'private, no-store' };
  switch (result.kind) {
    case 'bad':
      return new Response(shell(origin, '<p class="note">Enter a public https pricing page.</p>'), { headers });
    case 'later':
      return new Response(shell(origin, '<p class="note">Try again later.</p>'), { headers });
    case 'robots':
      await logPriceCheck(request, env, result.domain);
      return new Response(shell(origin, '<p class="note">That page asks not to be fetched.</p>'), { headers });
    case 'down':
      await logPriceCheck(request, env, result.domain);
      return new Response(shell(origin, '<p class="note">That page did not load.</p>'), { headers });
    case 'empty':
    case 'ok': {
      await logPriceCheck(request, env, result.domain);
      const pages = await listPricePages(env).catch(() => []);
      const brand = brandFromHost(result.domain);
      const lines = result.kind === 'ok' ? canonicalLines(result.rows, result.pageUrl, checked) : [];
      const articles = lines.map((line) => `<article><p>${escapeHtml(line)}</p></article>`).join('\n');
      const paste = lines.length
        ? `<pre>${escapeHtml(canonicalLlms(lines))}</pre>\n<pre>${escapeHtml(canonicalJsonLd(lines))}</pre>`
        : '<p class="note">No plan price was read on that page.</p>';
      const html = shell(origin, `${articles}\n${paste}\n${answerBlock(result.domain, brand, pages)}`, lines.length ? canonicalJsonLd(lines) : undefined);
      return new Response(html, { headers });
    }
    default: {
      const never: never = result.kind;
      return new Response(shell(origin, `<p class="note">${escapeHtml(String(never))}</p>`), { headers });
    }
  }
};
