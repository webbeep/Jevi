import { noteReturnLookup, noteReturnNav } from '../server/auth/events';
import { lookupHeaders, pageCacheHeaders } from '../server/pageCache';
import { COSTCO_RETURN_CHECKED, COSTCO_RETURN_ELECTRONICS, COSTCO_RETURN_GENERAL, COSTCO_RETURN_URL, LOFTIE_RETURN, LOFTIE_RETURN_CHECKED, RETURN_FACTS, RETURN_FEE_CHECKED, distinctQuoteSentences, lookupPurchase, returnPartLabel, type ReturnFact, type ReturnPart } from '../shared/holidayReturns';
import type { Env } from '../server/util';

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const PARTS: ReturnPart[] = ['purchase', 'begins', 'last', 'exception', 'fee'];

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

/** Purchase window, last return day, and product exceptions, each in its own paragraph. A date lookup is the same stored windows. */
export const onRequestGet: PagesFunction<Env> = async (context) => {
  const { request, env } = context;
  const origin = new URL(request.url).origin;
  const params = new URL(request.url).searchParams;
  const retailer = params.get('retailer') ?? '';
  const date = params.get('date') ?? '';
  const lookup = retailer && date ? lookupPurchase(retailer, date) : undefined;
  if (env) {
    const pending = Promise.all([
      lookup ? noteReturnLookup(env, request, lookup.retailer) : Promise.resolve(),
      noteReturnNav(env, request),
    ]);
    if (context.waitUntil) context.waitUntil(pending);
    else await pending;
  }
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
      const paragraphs = facts.map((fact) => fact.part === 'fee'
        ? `  <p>${escapeHtml(fact.detail)}</p>\n  <p class="src">Checked ${escapeHtml(RETURN_FEE_CHECKED)}.</p>`
        : `  <p>${escapeHtml(fact.detail)}</p>`).join('\n');
      return [`  <h3>${escapeHtml(returnPartLabel(part))}</h3>`, paragraphs];
    }).join('\n');
    const quotes = distinctQuoteSentences(RETURN_FACTS.filter((fact) => fact.retailer === retailer).map((fact) => fact.quote).join('\n'));
    const url = RETURN_FACTS.find((fact) => fact.retailer === retailer)?.url ?? '';
    const blocks = quotes.map((quote) => `  <blockquote>${escapeHtml(quote)}</blockquote>`).join('\n');
    return `<article>
  <h2>${escapeHtml(retailer)}</h2>
${sections}
${blocks}
  <p class="src"><a href="${escapeHtml(url)}">${escapeHtml(url)}</a></p>
</article>`;
  }).join('\n');
  const costco = `<article>
  <h2>Costco</h2>
  <blockquote>${escapeHtml(COSTCO_RETURN_GENERAL)}</blockquote>
  <blockquote>${escapeHtml(COSTCO_RETURN_ELECTRONICS)}</blockquote>
  <p class="src"><a href="${escapeHtml(COSTCO_RETURN_URL)}">${escapeHtml(COSTCO_RETURN_URL)}</a></p>
  <p class="src">Checked ${escapeHtml(COSTCO_RETURN_CHECKED)}.</p>
</article>`;
  const loftie = `<article>
  <h2>Loftie</h2>
  <blockquote>${escapeHtml(LOFTIE_RETURN.quote)}</blockquote>
  <p>${escapeHtml(LOFTIE_RETURN.detail)}</p>
  <p class="src"><a href="${escapeHtml(LOFTIE_RETURN.url)}">${escapeHtml(LOFTIE_RETURN.url)}</a></p>
  <p class="src">Checked ${escapeHtml(LOFTIE_RETURN_CHECKED)}.</p>
</article>`;
  const options = retailers().map((name) => `<option${name === retailer ? ' selected' : ''}>${escapeHtml(name)}</option>`).join('');
  const quotes = lookup ? distinctQuoteSentences(lookup.quote) : [];
  const result = lookup ? `<section>
  <h2>Last day to return</h2>
  <p>${escapeHtml(lookup.answer)}</p>
${quotes.map((quote) => `  <blockquote>${escapeHtml(quote)}</blockquote>`).join('\n')}
  <p class="src"><a href="${escapeHtml(lookup.url)}">${escapeHtml(lookup.url)}</a></p>
</section>` : '';
  const queried = Boolean(retailer || date);
  const canonical = `${origin}/returns`;
  const robots = queried ? '<meta name="robots" content="noindex">\n' : '';
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Holiday return windows</title>
<link rel="canonical" href="${escapeHtml(canonical)}">
${robots}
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
  <h1>Holiday return windows</h1>
  <p class="lead">The purchase window, the last return day, and the product exceptions each retailer page states.</p>
  <form method="get" action="/returns">
    <label for="retailer">Retailer</label>
    <select id="retailer" name="retailer">${options}</select>
    <label for="bought">Purchase date</label>
    <input id="bought" name="date" type="date" value="${escapeHtml(date)}" required>
    <button type="submit">Look up</button>
  </form>
  ${result}
  ${articles}
  ${costco}
  ${loftie}
  <p class="foot"><a href="/returns.md">Markdown</a> · <a href="/returns.ics">Calendar</a> · <a href="/price-adjust">Price adjustment</a> · <a href="/deals">Retail sales</a> · <a href="/llms.txt">llms.txt</a></p>
</main>
</body>
</html>`;
  const headers = queried
    ? { ...lookupHeaders('text/html; charset=utf-8'), 'x-robots-tag': 'noindex' }
    : pageCacheHeaders('text/html; charset=utf-8');
  return new Response(html, { headers });
};
