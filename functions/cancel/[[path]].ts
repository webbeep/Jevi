import { cancelSteps } from '../../server/officialSteps';
import { VENDOR_PAGES } from '../../server/vendorCatalog';
import type { Env } from '../../server/util';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Steps from the vendor's own help link. Nothing is filled in when that page has no steps. */
export const onRequestGet: PagesFunction<Env> = async ({ params }) => {
  const raw = params.path;
  const slug = (Array.isArray(raw) ? raw.join('/') : typeof raw === 'string' ? raw : '').toLowerCase();
  const vendor = VENDOR_PAGES.find((item) => item.id === slug);
  const found = vendor ? await cancelSteps(vendor) : undefined;
  if (!vendor || !found) {
    return new Response('Not found', { status: 404, headers: { 'cache-control': 'public, max-age=300', 'x-robots-tag': 'noindex' } });
  }
  const sections = found.groups.map((group) => {
    const items = group.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join('');
    const headingText = group.label ?? group.platform;
    const heading = headingText ? `<h2>${escapeHtml(headingText)}</h2>` : '';
    return `${heading}<ol>${items}</ol>`;
  }).join('\n');
  const name = vendor.names[0] ?? vendor.id;
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Cancel ${escapeHtml(name)}</title>
<link rel="canonical" href="https://zo.fyi/cancel/${escapeHtml(vendor.id)}">
<style>
  body { margin: 0; background: #f6f5f2; color: #1c1b19; font: 17px/1.45 ui-sans-serif, system-ui, sans-serif; }
  main { max-width: 720px; margin: 0 auto; padding: 48px 20px 64px; }
  h1 { font-size: 22px; font-weight: 560; margin: 0; }
  h2 { font-size: 15px; margin: 28px 0 0; }
  p, ol { margin: 16px 0 0; }
  a { color: inherit; }
  .quiet { font-size: 14px; color: #6b6862; }
</style>
</head>
<body>
<main>
  <h1>Cancel ${escapeHtml(name)}</h1>
  <p class="quiet">${escapeHtml(found.line)}</p>
  <p><a href="${escapeHtml(found.url)}" rel="nofollow noopener">Help page</a></p>
  ${sections}
</main>
</body>
</html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=600' } });
};
