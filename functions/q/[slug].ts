import { askedPage, questionStamp } from '../../shared/questionPage';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** The question is the title. The first paragraph is the dated answer. */
export const onRequestGet: PagesFunction = async ({ request, params }) => {
  const slug = Array.isArray(params.slug) ? params.slug[0] : params.slug;
  const page = slug ? askedPage(slug) : undefined;
  if (!page) return new Response('Not found', { status: 404 });
  const origin = new URL(request.url).origin;
  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [{
      '@type': 'Question',
      name: page.question,
      acceptedAnswer: { '@type': 'Answer', text: page.answer },
    }],
  };
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(page.question)}</title>
<link rel="canonical" href="${origin}/q/${page.slug}">
<script type="application/ld+json">${JSON.stringify(faq).replace(/</g, '\\u003c')}</script>
<style>
  body { margin: 0; background: #f6f5f2; color: #1c1b19; font: 16px/1.45 ui-sans-serif, system-ui, sans-serif; }
  main { max-width: 720px; margin: 0 auto; padding: 32px 20px 64px; }
  h1 { font-size: 22px; font-weight: 600; margin: 0 0 16px; }
  p { margin: 0 0 16px; }
  a { color: inherit; }
</style>
</head>
<body>
<main>
  <h1>${escapeHtml(page.question)}</h1>
  <p>${escapeHtml(page.answer)}</p>
  <p><a href="${escapeHtml(page.url)}">${escapeHtml(page.url)}</a></p>
</main>
</body>
</html>`;
  const stamp = questionStamp(page);
  return new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=600',
      'x-zo-source-hash': stamp.hash,
      'x-zo-source-date': stamp.date,
    },
  });
};
