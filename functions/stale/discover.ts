import { BROWSER_UA } from '../../server/pages';
import { gatherCandidates, staleQueries, targetAt, vendorStatus } from '../../server/staleFinder';
import type { Env } from '../../server/util';

async function serperUrls(q: string, env: Env): Promise<string[]> {
  if (!env.SERPER_API_KEY) return [];
  const res = await fetch('https://google.serper.dev/search', {
    method: 'POST',
    headers: { 'X-API-KEY': env.SERPER_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ q, num: 10, gl: 'us', hl: 'en' }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return [];
  const data = (await res.json()) as { organic?: { link?: string }[] };
  return (data.organic ?? []).map((row) => row.link).filter((url): url is string => typeof url === 'string');
}

async function zoUrls(q: string): Promise<string[]> {
  const res = await fetch(`https://zo.fyi/api/search?q=${encodeURIComponent(q)}&freshness=any`, {
    headers: { 'User-Agent': BROWSER_UA, Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return [];
  const data = (await res.json()) as { results?: { url?: string }[] };
  return (data.results ?? []).map((row) => row.url).filter((url): url is string => typeof url === 'string');
}

async function resultUrls(q: string, env: Env): Promise<string[]> {
  try {
    const fromSerper = await serperUrls(q, env);
    if (fromSerper.length) return fromSerper;
  } catch {
    // The public search is the fallback.
  }
  try {
    return await zoUrls(q);
  } catch {
    return [];
  }
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const url = new URL(request.url);
  const target = targetAt(Number(url.searchParams.get('i')));
  if (!target) return Response.json({ error: 'bad product' }, { status: 400 });
  const vendorMoved = await vendorStatus(target);
  const groups = vendorMoved
    ? await Promise.all(staleQueries(target).map((q) => resultUrls(q, env)))
    : [];
  const candidates = gatherCandidates(groups, target);
  return Response.json({
    i: Number(url.searchParams.get('i')),
    product: target.product,
    plan: target.plan,
    oldPrice: target.oldPrice,
    newPrice: target.newPrice,
    vendorMoved,
    candidates,
  }, { headers: { 'cache-control': 'no-store' } });
};
