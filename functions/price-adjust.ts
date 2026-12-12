import { notePriceAdjustLookup } from '../server/auth/events';
import { lookupHeaders, pageCacheHeaders } from '../server/pageCache';
import { ADJUST_FACTS, lookupPriceAdjust } from '../shared/priceAdjust';
import type { Env } from '../server/util';

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Whether the retailer page states a price-adjustment window for the purchase date, and the last day it states. */
export const onRequestGet: PagesFunction<Env> = async (context) => {
  const { request, env } = context;
  const origin = new URL(request.url).origin;
  const params = new URL(request.url).searchParams;
  const retailer = params.get('retailer') ?? '';
  const date = params.get('date') ?? '';
  const lookup = retailer && date ? lookupPriceAdjust(retailer, date) : undefined;
  if (env && lookup) {
    const pending = notePriceAdjustLookup(env, request, lookup.retailer);
    if (context.waitUntil) context.waitUntil(pending);
    else await pending;
  }
  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: ADJUST_FACTS.map((fact) => ({
      '@type': 'Question',
      name: `${fact.retailer} price adjustment`,
      acceptedAnswer: { '@type': 'Answer', text: fact.quotes.join(' ') },
    })),
  };
  const articles = ADJUST_FACTS.map((fact) => {
    const blocks = fact.quotes.map((quote) => `  <blockquote>${escapeHtml(quote)}</blockquote>`).join('\n');
    const checked = fact.checked ? `\n  <p class="src">Checked ${escapeHtml(fact.checked)}.</p>` : '';
    return `<article>
  <h2>${escapeHtml(fact.retailer)}</h2>
${blocks}${checked}
  <p class="src"><a href="${escapeHtml(fact.url)}">${escapeHtml(fact.url)}</a></p>
</article>`;
  }).join('\n');
  const options = ADJUST_FACTS.map((fact) => `<option${fact.retailer === retailer ? ' selected' : ''}>${escapeHtml(fact.retailer)}</option>`).join('');
  const quotes = lookup ? lookup.quote.split('\n') : [];
  const result = lookup ? `<section>
  <h2>Price adjustment</h2>
  <p>${escapeHtml(lookup.answer)}</p>
${quotes.map((quote) => `  <blockquote>${escapeHtml(quote)}</blockquote>`).join('\n')}
  <p class="src"><a href="${escapeHtml(lookup.url)}">${escapeHtml(lookup.url)}</a></p>
</section>` : '';
  const queried = Boolean(retailer || date);
  const canonical = `${origin}/price-adjust`;
  const robots = queried ? '<meta name="robots" content="noindex">\n' : '';
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Price adjustment</title>
<link rel="canonical" href="${escapeHtml(canonical)}">
${robots}
<meta name="description" content="Whether the retailer page states a price-adjustment window, and the last day it states.">
<script type="application/ld+json">${JSON.stringify(faq).replace(/</g, '\\u003c')}</script>
<style>
  body { margin: 0; background: #f6f5f2; color: #1c1b19; font: 16px/1.45 ui-sans-serif, system-ui, sans-serif; }
  main { max-width: 720px; margin: 0 auto; padding: 32px 20px 64px; }
  h1 { font-size: 22px; font-weight: 600; margin: 0 0 8px; }
  h2 { font-size: 18px; font-weight: 600; margin: 0 0 8px; }
  article { margin: 0 0 28px; }
  p { margin: 0 0 8px; }
  blockquote { margin: 8px 0; padding-left: 12px; border-left: 2px solid #d5d1c9; color: #3f3d39; font-size: 14px; }
  a { color: inherit; }
  form { display: flex; flex-wrap: wrap; gap: 8px; align-items: end; margin: 0 0 24px; }
  label { font-size: 14px; color: #3f3d39; }
  select, input, button { font: inherit; }
  .lead, .foot, .src { font-size: 14px; color: #6b6862; }
  .lead { margin: 0 0 24px; }
  .foot { margin-top: 32px; }
</style>
</head>
<body>
<main>
  <h1>Price adjustment</h1>
  <p class="lead">Whether the retailer page states a price-adjustment window, and the last day it states.</p>
  <form method="get" action="/price-adjust">
    <label for="retailer">Retailer</label>
    <select id="retailer" name="retailer">${options}</select>
    <label for="bought">Purchase date</label>
    <input id="bought" name="date" type="date" value="${escapeHtml(date)}" required>
    <label for="now">Today's price</label>
    <input id="now" name="price" inputmode="decimal" value="">
    <button type="submit">Look up</button>
  </form>
  ${result}
  ${articles}
  <p class="foot"><a href="/price-adjust.md">Markdown</a> · <a href="/returns">Holiday return windows</a> · <a href="/deals">Retail sales</a> · <a href="/llms.txt">llms.txt</a></p>
</main>
</body>
</html>`;
  const headers = queried
    ? { ...lookupHeaders('text/html; charset=utf-8'), 'x-robots-tag': 'noindex' }
    : pageCacheHeaders('text/html; charset=utf-8');
  return new Response(html, { headers });
};
