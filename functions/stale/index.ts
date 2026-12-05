const PAGE = `<!doctype html>
<html>
<head><meta charset="utf-8"><title>Stale prices</title></head>
<body>
<h1>Stale prices</h1>
<p id="status">Checking in batches of 3.</p>
<table>
<thead><tr><th>Product</th><th>Plan</th><th>Old</th><th>New</th><th>Third party</th><th>Checked</th><th>ms</th></tr></thead>
<tbody id="rows"></tbody>
</table>
<script>
const rows = document.getElementById('rows');
const status = document.getElementById('status');
const times = [];
let flagged = 0;
function cell(text) {
  const td = document.createElement('td');
  td.textContent = text;
  return td;
}
function addRow(product, plan, oldPrice, newPrice, url, checked, ms) {
  const tr = document.createElement('tr');
  tr.append(cell(product), cell(plan), cell(String(oldPrice)), cell(String(newPrice)));
  const link = document.createElement('td');
  if (url) {
    const a = document.createElement('a');
    a.href = url;
    a.textContent = url;
    link.append(a);
    flagged += 1;
  } else {
    link.textContent = 'none';
  }
  tr.append(link, cell(String(checked)), cell(String(ms)));
  rows.append(tr);
}
function median(values) {
  const sorted = values.slice().sort(function (a, b) { return a - b; });
  const mid = Math.floor(sorted.length / 2);
  if (!sorted.length) return 0;
  if (sorted.length % 2) return sorted[mid];
  return (sorted[mid - 1] + sorted[mid]) / 2;
}
async function one(i) {
  const started = performance.now();
  const found = await fetch('/stale/discover?i=' + i).then(function (res) { return res.json(); });
  if (!found.vendorMoved) {
    addRow(found.product, found.plan, found.oldPrice, found.newPrice, '', 0, Math.round(performance.now() - started));
    return;
  }
  let hit = '';
  let checked = 0;
  const candidates = found.candidates || [];
  for (let offset = 0; offset < candidates.length && !hit; offset += 3) {
    const params = new URLSearchParams({ i: String(i) });
    const batch = candidates.slice(offset, offset + 3);
    for (const url of batch) params.append('url', url);
    status.textContent = found.product + ' ' + found.plan + ', pages ' + (offset + 1) + '–' + Math.min(offset + 3, candidates.length);
    const scan = await fetch('/stale/scan?' + params.toString()).then(function (res) { return res.json(); });
    checked += scan.checked || 0;
    if (scan.hit && scan.hit.url) hit = scan.hit.url;
  }
  const ms = Math.round(performance.now() - started);
  times.push(ms);
  addRow(found.product, found.plan, found.oldPrice, found.newPrice, hit, checked, ms);
}
const products = 10;
for (let i = 0; i < products; i += 1) await one(i);
status.textContent = flagged + ' of ' + products + '. p50 ' + Math.round(median(times)) + ' ms. Batches of 3.';
</script>
</body>
</html>`;

export const onRequestGet: PagesFunction = async () =>
  new Response(PAGE, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
