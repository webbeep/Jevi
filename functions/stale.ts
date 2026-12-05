import { newLedger } from '../server/budget';
import { search } from '../server/search';
import { BROWSER_UA } from '../server/pages';
import { runStaleFinder, staleQueries, type StaleReport, type StaleTarget } from '../server/staleFinder';
import type { Env } from '../server/util';

async function resultUrls(q: string, env: Env): Promise<string[]> {
  if (env.SERPER_API_KEY) {
    const data = await search({ q, freshness: 'any', count: 8, lite: true }, env, { ledger: newLedger(), bypass: true });
    return data.results.map((row) => row.url);
  }
  const res = await fetch(`https://zo.fyi/api/search?q=${encodeURIComponent(q)}&freshness=any`, {
    headers: { 'User-Agent': BROWSER_UA, Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return [];
  const data = (await res.json()) as { results?: { url?: string }[] };
  return (data.results ?? []).map((row) => row.url).filter((url): url is string => typeof url === 'string');
}

async function searchUrls(target: StaleTarget, env: Env): Promise<string[]> {
  const query = staleQueries(target)[0] ?? target.product;
  return resultUrls(query, env).catch(() => []);
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch] ?? ch));
}

function page(report: StaleReport): string {
  const rows = [
    ...report.hits.map((hit) => `<tr><td>${escapeHtml(hit.product)}</td><td>${escapeHtml(hit.plan)}</td><td>${hit.oldPrice}</td><td>${hit.newPrice}</td><td><a href="${escapeHtml(hit.url)}">${escapeHtml(hit.url)}</a></td><td>${hit.ms}</td></tr>`),
    ...report.misses.map((miss) => `<tr><td>${escapeHtml(miss.product)}</td><td>${escapeHtml(miss.plan)}</td><td>${miss.oldPrice}</td><td>${miss.newPrice}</td><td>none</td><td>${miss.ms}</td></tr>`),
  ].join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>Stale prices</title></head><body><h1>Stale prices</h1><p>${report.flagged} of ${report.products} products. p50 ${report.p50Ms} ms.</p><table><thead><tr><th>Product</th><th>Plan</th><th>Old</th><th>New</th><th>Third party</th><th>ms</th></tr></thead><tbody>${rows}</tbody></table></body></html>`;
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const report = await runStaleFinder(undefined, (target) => searchUrls(target, env), { pages: 3, retryVendor: false });
  const url = new URL(request.url);
  if (url.searchParams.get('format') === 'json') {
    return Response.json(report, { headers: { 'cache-control': 'no-store' } });
  }
  return new Response(page(report), {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
  });
};
