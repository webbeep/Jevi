export interface PublicPrice {
  slug: string;
  product: string;
  plan: string;
  amount: number;
  period: string;
  checked: string;
}

export const DATA_HEADLINE = 'Verified SaaS & subscription prices, re-read daily from vendor pages — JSON/CSV';

export const DATA_ATTRIBUTION = 'Verified prices from https://zo.fyi/data. Attribute zo.fyi when you use them.';

const SAMPLE = 5;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function pricesDocument(pages: readonly PublicPrice[]): { attribution: string; prices: PublicPrice[] } {
  return {
    attribution: DATA_ATTRIBUTION,
    prices: pages.map((page) => ({
      slug: page.slug,
      product: page.product,
      plan: page.plan,
      amount: page.amount,
      period: page.period,
      checked: page.checked.slice(0, 10),
    })),
  };
}

/** The public data page. Five rows from the live table, and a request form that does not send mail. */
export function dataPageHtml(pages: readonly PublicPrice[], sent: boolean): string {
  const sample = pages.slice(0, SAMPLE);
  const rows = sample.map((page) => `<tr><td>${escapeHtml(page.product)}</td><td>${escapeHtml(page.plan)}</td><td>${escapeHtml(String(page.amount))}</td><td>${escapeHtml(page.period)}</td><td>${escapeHtml(page.slug)}</td></tr>`).join('');
  const note = sent ? '<p class="note">Request received. Nothing is emailed.</p>' : '';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Price data</title>
<meta name="description" content="${escapeHtml(DATA_HEADLINE)}">
<link rel="canonical" href="https://zo.fyi/data">
<style>
  body { margin: 0; background: #f6f5f2; color: #1c1b19; font: 16px/1.45 ui-sans-serif, system-ui, sans-serif; }
  main { max-width: 720px; margin: 0 auto; padding: 48px 20px 64px; }
  h1 { font-size: 22px; font-weight: 560; letter-spacing: -0.02em; margin: 0; }
  p, h2 { margin: 28px 0 0; }
  h2 { font-size: 15px; font-weight: 560; }
  a { color: inherit; }
  table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 14px; }
  td, th { text-align: left; padding: 6px 8px 6px 0; border-top: 1px solid #e4e1db; font-weight: 400; }
  form { margin-top: 12px; display: grid; gap: 10px; max-width: 360px; }
  input { font: inherit; padding: 8px 10px; border: 1px solid #d9d6d0; border-radius: 8px; background: #fff; }
  button { font: inherit; padding: 8px 12px; border: 0; border-radius: 8px; background: #1c1b19; color: #f6f5f2; width: fit-content; }
  .note { font-size: 14px; }
  .quiet { font-size: 14px; color: #6b6862; }
</style>
</head>
<body>
<main>
  <h1>${escapeHtml(DATA_HEADLINE)}</h1>
  <p class="quiet">${escapeHtml(DATA_ATTRIBUTION)} The free file is <a href="/data/prices.json">JSON</a>. Bulk access can include CSV. <a href="/cards">Card fees</a>. <a href="/check">Check a price</a>.</p>
  <h2>Schema</h2>
  <p class="quiet">slug, product, plan, amount, period, checked</p>
  <h2>Sample</h2>
  <table>
    <thead><tr><th>Product</th><th>Plan</th><th>Amount</th><th>Period</th><th>Slug</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <h2>Request bulk/API access</h2>
  ${note}
  <form method="post" action="/api/data-access">
    <input name="email" type="email" required maxlength="120" autocomplete="email" placeholder="Email">
    <input name="use_case" maxlength="280" placeholder="Use case (optional)">
    <button type="submit">Request access</button>
  </form>
</main>
</body>
</html>`;
}
