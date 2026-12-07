import { basisLines, billingViews, checkedLabel, type PricePage } from './pricePage';

export const CHECK_HEADLINE = 'Is AI quoting your price right?';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** The verified plan table and a form that only stores the product name. */
export function checkPageHtml(pages: readonly PricePage[], sent: boolean): string {
  const views = billingViews(pages).filter((view) => view.monthly !== undefined || view.yearlyPerMonth !== undefined || view.yearlyTotal !== undefined);
  const rows = views.map((view) => {
    const fields = basisLines(view).join(' · ');
    const host = (() => {
      try { return new URL(view.vendorUrl).hostname.replace(/^www\./, ''); } catch { return ''; }
    })();
    return `<tr><td>${escapeHtml(view.product)}</td><td>${escapeHtml(view.plan)}</td><td>${escapeHtml(fields)}</td><td><a href="${escapeHtml(view.vendorUrl)}">${escapeHtml(host)}</a></td><td>${escapeHtml(checkedLabel(view.checked))}</td></tr>`;
  }).join('');
  const note = sent ? '<p class="note">Saved. Nothing is emailed.</p>' : '';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(CHECK_HEADLINE)}</title>
<meta name="description" content="Verified plan prices from the vendor's own page, with the date they were checked.">
<link rel="canonical" href="https://zo.fyi/check">
<style>
  body { margin: 0; background: #f6f5f2; color: #1c1b19; font: 16px/1.45 ui-sans-serif, system-ui, sans-serif; }
  main { max-width: 880px; margin: 0 auto; padding: 48px 20px 64px; }
  h1 { font-size: 22px; font-weight: 560; letter-spacing: -0.02em; margin: 0; }
  p, h2 { margin: 28px 0 0; }
  h2 { font-size: 15px; font-weight: 560; }
  a { color: inherit; }
  table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 14px; }
  td, th { text-align: left; padding: 6px 8px 6px 0; border-top: 1px solid #e4e1db; font-weight: 400; vertical-align: top; }
  form { margin-top: 12px; display: grid; gap: 10px; max-width: 360px; }
  input { font: inherit; padding: 8px 10px; border: 1px solid #d9d6d0; border-radius: 8px; background: #fff; }
  button { font: inherit; padding: 8px 12px; border: 0; border-radius: 8px; background: #1c1b19; color: #f6f5f2; width: fit-content; }
  .note { font-size: 14px; }
  .quiet { font-size: 14px; color: #6b6862; }
</style>
</head>
<body>
<main>
  <h1>${escapeHtml(CHECK_HEADLINE)}</h1>
  <p class="quiet">Each row is a price read on the vendor's own site. The date is the day that page was checked.</p>
  <table>
    <thead><tr><th>Vendor</th><th>Plan</th><th>Price</th><th>Source</th><th>Checked</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <h2>Check my product</h2>
  ${note}
  <form method="post" action="/api/check">
    <input name="product" required maxlength="120" placeholder="Product name">
    <button type="submit">Check</button>
  </form>
  <p class="quiet"><a href="/price">Prices</a> · <a href="/data">Price data</a></p>
</main>
</body>
</html>`;
}
