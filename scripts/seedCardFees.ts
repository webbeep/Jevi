/**
 * Re-read issuer pages and print SQL for the card-fee rows.
 * A PDF disclosure is read with the local PDF text extract. Run with --apply to write production D1.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { agreementAnnualFee, pageFromCardFee } from '../server/cardFee.ts';
import { ISSUER_CARDS } from '../server/issuerCatalog.ts';
import type { PricePage } from '../shared/pricePage.ts';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const GONE = ['us-bank-altitude-reserve-annual-fee', 'bank-of-america-customized-cash-annual-fee'];

function sqlString(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

async function readUrl(url: string): Promise<{ ok: boolean; final: string; body: string }> {
  const res = await fetch(url, {
    headers: { 'user-agent': UA, accept: 'text/html,application/pdf' },
    redirect: 'follow',
    signal: AbortSignal.timeout(25000),
  });
  return { ok: res.ok, final: res.url, body: await res.text() };
}

function pdfText(url: string): string {
  const dir = mkdtempSync(join(tmpdir(), 'zo-fee-'));
  const file = join(dir, 'fee.pdf');
  execFileSync('curl', ['-fsSL', '-A', UA, '-o', file, url], { stdio: 'inherit' });
  const text = execFileSync('python3', ['-c', `
from pypdf import PdfReader
import sys
print('\\n'.join((p.extract_text() or '') for p in PdfReader(sys.argv[1]).pages[:2]))
`, file], { encoding: 'utf8', maxBuffer: 4_000_000 });
  return text;
}

function rowSql(page: PricePage): string {
  const extra = page.card ? JSON.stringify({ lines: page.extra ?? [], card: page.card }) : null;
  return `INSERT INTO price_pages (slug, product, plan, amount, period, vendor_url, checked, changed, extra)
VALUES (${sqlString(page.slug)}, ${sqlString(page.product)}, ${sqlString(page.plan)}, ${page.amount}, ${sqlString(page.period)}, ${sqlString(page.vendorUrl)}, ${sqlString(page.checked)}, NULL, ${extra ? sqlString(extra) : 'NULL'})
ON CONFLICT(slug) DO UPDATE SET
  product = excluded.product, plan = excluded.plan, amount = excluded.amount,
  period = excluded.period, vendor_url = excluded.vendor_url, checked = excluded.checked,
  changed = excluded.changed, extra = excluded.extra;
DELETE FROM price_gone WHERE slug = ${sqlString(page.slug)};`;
}

async function main(): Promise<void> {
  const checked = new Date().toISOString().slice(0, 10);
  const pages: PricePage[] = [];
  for (const card of ISSUER_CARDS) {
    if (card.retired) {
      console.error(`skip ${card.id} retired`);
      continue;
    }
    let html = '';
    let final = card.url;
    try {
      const got = await readUrl(card.url);
      html = got.body;
      final = got.final;
      if (!got.ok) throw new Error(String(got.ok));
    } catch (err) {
      console.error(`fail ${card.id} ${String(err).slice(0, 120)}`);
      continue;
    }
    const leaf = new URL(card.url).pathname.split('/').filter(Boolean).pop() ?? '';
    if (leaf && !new URL(final).pathname.includes(leaf)) {
      console.error(`skip ${card.id} redirected`);
      continue;
    }
    let agreement = '';
    if (card.disclosure?.toLowerCase().endsWith('.pdf')) {
      try {
        agreement = pdfText(card.disclosure);
      } catch (err) {
        console.error(`pdf ${card.id} ${String(err).slice(0, 160)}`);
      }
    }
    let rates = '';
    if (card.rates) {
      try {
        rates = card.rates.toLowerCase().endsWith('.pdf') ? pdfText(card.rates) : (await readUrl(card.rates)).body;
      } catch (err) {
        console.error(`rates ${card.id} ${String(err).slice(0, 160)}`);
      }
    }
    const page = pageFromCardFee(card, html, checked, agreement, rates || undefined);
    if (!page) {
      console.error(`none ${card.id}`);
      continue;
    }
    pages.push(page);
    const apr = page.card?.apr;
    const intro = apr?.purchaseIntroMonths ? `${apr.purchaseIntroRate}/${apr.purchaseIntroMonths}m` : apr?.purchaseIntroNone ? 'no-intro' : '-';
    console.error(`ok ${card.id} ${page.amount} ${page.card?.unpriced ? 'unpriced' : ''} ftf=${page.card?.foreign?.phrase ?? '-'} apr=${intro} cash=${apr?.cashAdvance ?? '-'} ${page.slug}`);
  }
  const goneSql = GONE.map((slug) => `INSERT INTO price_gone (slug) VALUES (${sqlString(slug)}) ON CONFLICT(slug) DO NOTHING;\nDELETE FROM price_pages WHERE slug = ${sqlString(slug)};`).join('\n');
  const sql = `${pages.map(rowSql).join('\n')}\n${goneSql}\n`;
  const out = join(tmpdir(), 'zo-card-fees.sql');
  writeFileSync(out, sql);
  console.error(`sql ${out} pages ${pages.length}`);
  if (process.argv.includes('--apply')) {
    execFileSync('npx', ['wrangler', 'd1', 'execute', 'zo2-db', '--remote', '--file', out], { stdio: 'inherit' });
  } else {
    console.log(out);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
