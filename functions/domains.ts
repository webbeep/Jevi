import { domainCompareLines, domainPageLines, PORKBUN_URL } from '../shared/domainPrice';
import { registrarPageLines, NAMECHEAP_DOMAINS } from '../shared/registrarPrice';
import { plainVendorUrl } from '../shared/vendorLink';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** First-year and renewal prices Porkbun states, plus the 2-year and 5-year totals. */
export const onRequestGet: PagesFunction = async ({ request }) => {
  const origin = new URL(request.url).origin;
  const lines = [...domainPageLines(), ...domainCompareLines(), ...registrarPageLines()];
  const href = plainVendorUrl(PORKBUN_URL) ?? PORKBUN_URL;
  const namecheapHref = plainVendorUrl(NAMECHEAP_DOMAINS) ?? NAMECHEAP_DOMAINS;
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
<title>Domain renewal</title>
<link rel="canonical" href="${origin}/domains">
<meta name="description" content="Porkbun first-year registration and renewal, and Namecheap listed prices beside the Porkbun price for the same role.">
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
  <h1>Domain renewal</h1>
  <p class="lead">Porkbun states these first-year and renewal prices for a non-premium single-year registration. Two years is the first year plus one renewal. Five years is the first year plus four renewals. A same-price line is a control. A comparison line is a pair whose cheaper first year is not the cheaper 5-year total. A registrar line is a Namecheap listed price for one role, the ICANN fee when that list includes the extension, and the Porkbun price for the same role.</p>
  ${articles}
  <p class="foot"><a href="${escapeHtml(href)}" rel="nofollow noopener" target="_blank">porkbun.com</a> · <a href="${escapeHtml(namecheapHref)}" rel="nofollow noopener" target="_blank">namecheap.com</a> · <a href="/domains.md">Markdown</a> · <a href="/llms.txt">llms.txt</a></p>
</main>
</body>
</html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=600' } });
};
