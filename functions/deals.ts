import { pageCacheHeaders } from '../server/pageCache';
import { RETAIL_DEALS } from '../shared/retailDeals';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Sale price, the reference price in the page's own words, and the dates the page states. */
export const onRequestGet: PagesFunction = async ({ request }) => {
  const origin = new URL(request.url).origin;
  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: RETAIL_DEALS.map((card) => ({
      '@type': 'Question',
      name: `${card.retailer} ${card.item}`,
      acceptedAnswer: { '@type': 'Answer', text: card.detail },
    })),
  };
  const articles = RETAIL_DEALS.map((card) => `<article>
  <h2>${escapeHtml(card.retailer)} ${escapeHtml(card.item)}</h2>
  <p>${escapeHtml(card.detail)}</p>
  <blockquote>${escapeHtml(card.quote)}</blockquote>
  <p class="src"><a href="${escapeHtml(card.url)}" data-deal="${escapeHtml(new URL(card.url).hostname.replace(/^www\./, ''))}">retailer page</a></p>
</article>`).join('\n');
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Retail sales</title>
<link rel="canonical" href="${origin}/deals">
<meta name="description" content="The sale price, the reference price in the page's own words, and the dates the page states.">
<script type="application/ld+json">${JSON.stringify(faq).replace(/</g, '\\u003c')}</script>
<style>
  body { margin: 0; background: #f6f5f2; color: #1c1b19; font: 16px/1.45 ui-sans-serif, system-ui, sans-serif; }
  main { max-width: 720px; margin: 0 auto; padding: 32px 20px 64px; }
  h1 { font-size: 22px; font-weight: 600; margin: 0 0 8px; }
  h2 { font-size: 16px; font-weight: 600; margin: 0 0 6px; }
  article { margin: 0 0 22px; }
  p { margin: 0 0 8px; }
  blockquote { margin: 0 0 8px; padding-left: 12px; border-left: 2px solid #d5d1c9; color: #3f3d39; font-size: 14px; }
  a { color: inherit; }
  .lead, .foot, .src { font-size: 14px; color: #6b6862; }
  .lead { margin: 0 0 24px; }
  .foot { margin-top: 32px; }
</style>
</head>
<body>
<main>
  <h1>Retail sales</h1>
  <p class="lead">The sale price, the reference price in the page's own words, and the dates the page states.</p>
  ${articles}
  <p class="foot"><a href="/deals.md">Markdown</a> · <a href="/deals.rss">RSS</a> · <a href="/promos">Promo windows</a> · <a href="/returns">Returns</a> · <a href="/price-adjust">Price adjustment</a> · <a href="/llms.txt">llms.txt</a></p>
</main>
<script>document.querySelectorAll('a[data-deal]').forEach(function(a){a.addEventListener('click',function(){var b=JSON.stringify({name:'deals_outbound',props:{host:a.getAttribute('data-deal')||''}});if(navigator.sendBeacon)navigator.sendBeacon('/api/events',new Blob([b],{type:'application/json'}));});});</script>
</body>
</html>`;
  return new Response(html, { headers: pageCacheHeaders('text/html; charset=utf-8') });
};
