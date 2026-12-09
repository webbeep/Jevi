import { billingViews, planSentence, siblingForeignSentences, siblingIntroSentences, type BillingView } from '../shared/pricePage';
import { listPricePages } from '../server/pricePages';
import { issuerClickScript, plainVendorUrl, vendorHost } from '../shared/vendorLink';
import type { Env } from '../server/util';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function issuerLink(view: BillingView): string {
  const href = plainVendorUrl(view.vendorUrl);
  const host = href ? vendorHost(view.vendorUrl) : undefined;
  const slug = view.slugs[0] ?? '';
  if (!href || !host || !slug) return '';
  const safeSlug = slug.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 80);
  const safeHost = host.toLowerCase().replace(/[^a-z0-9.-]/g, '').slice(0, 80);
  return `<a data-issuer data-slug="${escapeHtml(safeSlug)}" data-vendor="${escapeHtml(safeHost)}" href="${escapeHtml(href)}" rel="nofollow noopener" target="_blank">Go to issuer</a>`;
}

/** One sentence per card whose fee is on the issuer page. */
export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const origin = new URL(request.url).origin;
  const views = billingViews(await listPricePages(env)).filter((view) => view.card);
  const rows = views.map((view) => {
    const slug = view.slugs[0] ?? '';
    const sentence = planSentence(view);
    return `<article>
  <p>${escapeHtml(sentence)}</p>
  <p class="src"><a href="${origin}/price/${escapeHtml(slug)}">permalink</a> · ${issuerLink(view)}</p>
</article>`;
  }).join('\n');
  const siblings = siblingForeignSentences(views);
  const intros = siblingIntroSentences(views);
  const siblingHtml = siblings.length
    ? `<section id="foreign-transaction-fees">
  <h2>Foreign transaction fees</h2>
  ${siblings.map((line) => `<p>${escapeHtml(line)}</p>`).join('\n  ')}
</section>`
    : '';
  const introHtml = intros.length
    ? `<section id="purchase-intro-apr">
  <h2>Purchase intro APR</h2>
  ${intros.map((line) => `<p>${escapeHtml(line)}</p>`).join('\n  ')}
</section>`
    : '';
  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      ...views.map((view) => ({
        '@type': 'Question',
        name: `What does ${view.product} annual fee cost?`,
        acceptedAnswer: { '@type': 'Answer', text: planSentence(view) },
      })),
      ...siblings.map((line) => ({
        '@type': 'Question',
        name: `What is the foreign transaction fee for ${line.split(' foreign transaction fee')[0] ?? ''}?`,
        acceptedAnswer: { '@type': 'Answer', text: line },
      })),
      ...intros.map((line) => ({
        '@type': 'Question',
        name: `How long is the purchase intro APR for ${line.split(' purchase intro APR')[0] ?? ''}?`,
        acceptedAnswer: { '@type': 'Answer', text: line },
      })),
    ],
  };
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Card annual fees</title>
<link rel="canonical" href="${origin}/cards">
<meta name="description" content="Annual fees stated on the issuer page, including a first-year fee when the issuer states one.">
<script type="application/ld+json">${JSON.stringify(faq).replace(/</g, '\\u003c')}</script>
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
  <h1>Card annual fees</h1>
  <p class="lead">One sentence per card. The figures are the ones on the issuer page.</p>
  ${rows}
  ${siblingHtml}
  ${introHtml}
  <p class="foot"><a href="/price">Prices</a> · <a href="/data">Price data</a></p>
  ${issuerClickScript()}
</main>
</body>
</html>`;
  return new Response(html, {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=600' },
  });
};
