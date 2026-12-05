import { SCAN_BATCH, inspectPages, targetAt } from '../../server/staleFinder';

export const onRequestGet: PagesFunction = async ({ request }) => {
  const url = new URL(request.url);
  const target = targetAt(Number(url.searchParams.get('i')));
  if (!target) return Response.json({ error: 'bad product' }, { status: 400 });
  const urls = url.searchParams.getAll('url').slice(0, SCAN_BATCH);
  const rows = await inspectPages(target, urls);
  const hitRow = rows.find((row) => row.stale);
  return Response.json({
    i: Number(url.searchParams.get('i')),
    checked: rows.length,
    rows,
    hit: hitRow
      ? { url: hitRow.url, product: target.product, plan: target.plan, oldPrice: target.oldPrice, newPrice: target.newPrice }
      : null,
  }, { headers: { 'cache-control': 'no-store' } });
};
