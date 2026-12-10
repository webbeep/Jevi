import { saveApiWaitlist } from '../../server/apiPublic';
import type { Env } from '../../server/util';

const LEAD = 'Keyless answers from stored January 2027 changes.';
const PRICE = 'Pro API $2 per 1k (waitlist).';
const ENDPOINT = 'GET /api/v1/answer?q= returns answer, source_url, changed_from, effective_date, and ms.';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function page(origin: string, note: string): string {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: 'API',
    description: `${LEAD} ${PRICE} ${ENDPOINT}`,
    url: `${origin}/api`,
  };
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>API</title>
<link rel="canonical" href="${origin}/api">
<meta name="description" content="${LEAD} ${PRICE} ${ENDPOINT}">
<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>
<style>
  body { margin: 0; background: #f6f5f2; color: #1c1b19; font: 16px/1.45 ui-sans-serif, system-ui, sans-serif; }
  main { max-width: 720px; margin: 0 auto; padding: 32px 20px 64px; }
  h1 { font-size: 22px; font-weight: 600; margin: 0 0 8px; }
  p { margin: 0; }
  a { color: inherit; }
  .lead, .price, .endpoint, .foot, .note { font-size: 14px; }
  .lead { margin: 0 0 8px; }
  .price { margin: 0 0 8px; }
  .endpoint { margin: 0 0 24px; color: #6b6862; }
  form { display: grid; gap: 12px; max-width: 360px; }
  label { display: grid; gap: 4px; font-size: 14px; }
  input { font: inherit; padding: 8px 10px; border: 1px solid #d5d1c9; border-radius: 6px; background: #fff; }
  button { font: inherit; padding: 8px 12px; border: 0; border-radius: 6px; background: #1c1b19; color: #f6f5f2; width: fit-content; }
  .note { margin: 12px 0 0; }
  .foot { margin-top: 32px; color: #6b6862; }
  code { font: 13px/1.4 ui-monospace, monospace; }
</style>
</head>
<body>
<main>
  <h1>API</h1>
  <p class="lead">${LEAD}</p>
  <p class="price">${PRICE}</p>
  <p class="endpoint"><code>${ENDPOINT}</code></p>
  <form method="post" action="/api">
    <label>Email <input type="email" name="email" required maxlength="120" autocomplete="email"></label>
    <button type="submit">Join the waitlist</button>
  </form>
  ${note ? `<p class="note">${escapeHtml(note)}</p>` : ''}
  <p class="foot"><a href="/changes/2027-01">January 2027 changes</a> · <a href="/llms.txt">llms.txt</a></p>
</main>
</body>
</html>`;
}

function html(origin: string, note: string, status = 200, cache = 'public, max-age=600'): Response {
  return new Response(page(origin, note), {
    status,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': cache },
  });
}

export const onRequest: PagesFunction<Env> = async ({ request, env }) => {
  const origin = new URL(request.url).origin;
  if (request.method === 'GET') return html(origin, '');
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  const form = await request.formData();
  const saved = await saveApiWaitlist(request, env, String(form.get('email') ?? ''));
  if (saved.status === 200) return html(origin, 'Saved.', 200, 'private, no-store');
  return html(origin, saved.error ?? 'Enter an email address.', saved.status, 'private, no-store');
};
