import { OFFICIAL_DECK } from '../../server/officialDeckData';
import { readHelpHtml, readStamp, stillStated } from '../../server/officialSteps';
import type { Env } from '../../server/util';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function slugOf(product: string, procedure: string): string {
  return `${product}-${procedure}`;
}

/** The same saved card the stream serves, cached at the edge like a price page. */
export const onRequestGet: PagesFunction<Env> = async ({ params }) => {
  const raw = params.path;
  const slug = (Array.isArray(raw) ? raw.join('/') : typeof raw === 'string' ? raw : '').toLowerCase();
  const card = OFFICIAL_DECK.find((item) => slugOf(item.product, item.procedure) === slug);
  if (!card) {
    return new Response('Not found', { status: 404, headers: { 'cache-control': 'public, max-age=300', 'x-robots-tag': 'noindex' } });
  }
  const readAt = Date.parse(card.read);
  const old = Number.isNaN(readAt) || Date.now() - readAt > WEEK_MS;
  if (old) {
    const checks = await Promise.all(card.sources.map(async (source) => {
      const html = await readHelpHtml(source.url);
      const steps = source.groups.flatMap((group) => group.steps);
      return Boolean(html && stillStated(html, steps));
    }));
    if (!checks.every(Boolean)) {
      return new Response('Not found', { status: 404, headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
    }
  }
  const stamp = readStamp(new Date(`${card.read}T00:00:00Z`));
  const sections = card.sources.flatMap((source) => source.groups.map((group) => {
    const items = group.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join('');
    const heading = group.label ? `<h2>${escapeHtml(group.label)}</h2>` : '';
    return `${heading}<ol>${items}</ol>`;
  })).join('\n');
  const links = card.sources.map((source) => `<p><a href="${escapeHtml(source.url)}" rel="nofollow noopener">${escapeHtml(source.label || `${card.name} help`)}</a></p>`).join('\n');
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(card.title)}</title>
<link rel="canonical" href="https://zo.fyi/how/${escapeHtml(slug)}">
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
  <h1>${escapeHtml(card.title)}</h1>
  <p class="quiet">from ${escapeHtml(card.name)} help · read ${escapeHtml(stamp)}</p>
  ${links}
  ${sections}
</main>
</body>
</html>`;
  return new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': old ? 'no-store' : 'public, max-age=600',
    },
  });
};
