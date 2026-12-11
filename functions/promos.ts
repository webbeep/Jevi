import { PROMO_WINDOWS } from '../shared/promoWindow';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Promo price, struck price, billing period, and end date, when the vendor page states them. */
export const onRequestGet: PagesFunction = async ({ request }) => {
  const origin = new URL(request.url).origin;
  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: PROMO_WINDOWS.map((card) => ({
      '@type': 'Question',
      name: `${card.product} ${card.plan}`,
      acceptedAnswer: { '@type': 'Answer', text: card.detail },
    })),
  };
  const articles = PROMO_WINDOWS.map((card) => {
    const quotes = card.quote.split('\n').map((line) => `<blockquote>${escapeHtml(line)}</blockquote>`).join('\n');
    return `<article>
  <h2>${escapeHtml(card.product)} ${escapeHtml(card.plan)}</h2>
  <p>${escapeHtml(card.detail)}</p>
  ${quotes}
  <p class="src"><a href="${escapeHtml(card.url)}">vendor page</a></p>
</article>`;
  }).join('\n');
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Promo windows</title>
<link rel="canonical" href="${origin}/promos">
<meta name="description" content="Promo price, struck-through price, billing period, and end date, when the vendor page states them.">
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
  <h1>Promo windows</h1>
  <p class="lead">The promo price, the struck-through price, the billing period, and the end date, when the vendor page states them.</p>
  ${articles}
  <p class="foot"><a href="/traps">Price traps</a> · <a href="/llms.txt">llms.txt</a></p>
</main>
</body>
</html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=600' } });
};
