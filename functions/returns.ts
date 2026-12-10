import { RETURN_FACTS, returnPartLabel, type ReturnFact, type ReturnPart } from '../shared/holidayReturns';

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const PARTS: ReturnPart[] = ['purchase', 'begins', 'last', 'exception'];

function retailers(): string[] {
  const names: string[] = [];
  for (const fact of RETURN_FACTS) {
    if (!names.includes(fact.retailer)) names.push(fact.retailer);
  }
  return names;
}

function factsFor(retailer: string, part: ReturnPart): ReturnFact[] {
  return RETURN_FACTS.filter((fact) => fact.retailer === retailer && fact.part === part);
}

/** Purchase window, last return day, and product exceptions, each in its own paragraph. */
export const onRequestGet: PagesFunction = async ({ request }) => {
  const origin = new URL(request.url).origin;
  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: RETURN_FACTS.map((fact) => ({
      '@type': 'Question',
      name: `${fact.retailer} ${returnPartLabel(fact.part)}`,
      acceptedAnswer: { '@type': 'Answer', text: fact.detail },
    })),
  };
  const articles = retailers().map((retailer) => {
    const sections = PARTS.flatMap((part) => {
      const facts = factsFor(retailer, part);
      if (!facts.length) return [];
      const paragraphs = facts.map((fact) => `  <p>${escapeHtml(fact.detail)}</p>`).join('\n');
      return [`  <h3>${escapeHtml(returnPartLabel(part))}</h3>`, paragraphs];
    }).join('\n');
    const quotes = [...new Set(RETURN_FACTS.filter((fact) => fact.retailer === retailer).map((fact) => fact.quote))];
    const url = RETURN_FACTS.find((fact) => fact.retailer === retailer)?.url ?? '';
    const blocks = quotes.map((quote) => `  <blockquote>${escapeHtml(quote)}</blockquote>`).join('\n');
    return `<article>
  <h2>${escapeHtml(retailer)}</h2>
${sections}
${blocks}
  <p class="src"><a href="${escapeHtml(url)}">${escapeHtml(url)}</a></p>
</article>`;
  }).join('\n');
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Holiday return windows</title>
<link rel="canonical" href="${origin}/returns">
<meta name="description" content="The purchase window, the last return day, and the product exceptions each retailer page states.">
<script type="application/ld+json">${JSON.stringify(faq).replace(/</g, '\\u003c')}</script>
<style>
  body { margin: 0; background: #f6f5f2; color: #1c1b19; font: 16px/1.45 ui-sans-serif, system-ui, sans-serif; }
  main { max-width: 720px; margin: 0 auto; padding: 32px 20px 64px; }
  h1 { font-size: 22px; font-weight: 600; margin: 0 0 8px; }
  h2 { font-size: 18px; font-weight: 600; margin: 0 0 8px; }
  h3 { font-size: 14px; font-weight: 600; margin: 12px 0 4px; color: #3f3d39; }
  article { margin: 0 0 28px; }
  p { margin: 0 0 8px; }
  blockquote { margin: 8px 0; padding-left: 12px; border-left: 2px solid #d5d1c9; color: #3f3d39; font-size: 14px; }
  a { color: inherit; }
  .lead, .foot, .src { font-size: 14px; color: #6b6862; }
  .lead { margin: 0 0 24px; }
  .foot { margin-top: 32px; }
</style>
</head>
<body>
<main>
  <h1>Holiday return windows</h1>
  <p class="lead">The purchase window, the last return day, and the product exceptions each retailer page states.</p>
  ${articles}
  <p class="foot"><a href="/llms.txt">llms.txt</a></p>
</main>
</body>
</html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=600' } });
};
