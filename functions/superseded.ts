import { chainPageLines } from '../shared/superseded';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Rules whose figure or date was corrected, delayed, withdrawn, or stayed. */
export const onRequestGet: PagesFunction = async ({ request }) => {
  const origin = new URL(request.url).origin;
  const lines = chainPageLines();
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
<title>Superseded rules</title>
<link rel="canonical" href="${origin}/superseded">
<meta name="description" content="The figure or date in force after a Federal Register correction, delay, withdrawal, or stay, with the chain back to the earlier document.">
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
  <h1>Superseded rules</h1>
  <p class="lead">The figure or date in force now. Each sentence names the earlier document, the change, the dates, and the Federal Register link. Newest change first.</p>
  ${articles}
  <p class="foot"><a href="/superseded.md">Markdown</a> · <a href="/rules">Rules</a> · <a href="/price-changes">Plan price changes</a> · <a href="/changes">72-hour changes</a> · <a href="/2027">2027 changes</a> · <a href="/llms.txt">llms.txt</a></p>
</main>
</body>
</html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=600' } });
};
