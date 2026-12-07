import { moneyText } from '../shared/pricePage';
import type { PriceChange } from '../shared/priceChange';
import { d1 } from './auth/env';
import { provenChanges } from './priceChangeProof';
import type { Env } from './util';

const SCHEMA = `CREATE TABLE IF NOT EXISTS price_changes (
  slug TEXT PRIMARY KEY,
  product TEXT NOT NULL,
  plan TEXT NOT NULL,
  basis TEXT NOT NULL,
  unit TEXT NOT NULL,
  old_amount REAL NOT NULL,
  new_amount REAL NOT NULL,
  detected TEXT NOT NULL,
  vendor_url TEXT NOT NULL,
  archive_url TEXT NOT NULL,
  archive_day TEXT NOT NULL
)`;

function row(record: Record<string, unknown>): PriceChange {
  return {
    slug: String(record.slug),
    product: String(record.product),
    plan: String(record.plan),
    basis: record.basis === 'yearly' ? 'yearly' : 'monthly',
    unit: record.unit === 'year' ? 'year' : 'month',
    oldAmount: Number(record.old_amount),
    newAmount: Number(record.new_amount),
    detected: String(record.detected),
    vendorUrl: String(record.vendor_url),
    archiveUrl: String(record.archive_url),
    archiveDay: String(record.archive_day),
  };
}

/** Write the re-verify diffs. Does not delete a change that a later read no longer lists. */
export async function rememberChanges(env: Env, changes: readonly PriceChange[]): Promise<void> {
  const db = d1(env);
  if (!db || !changes.length) return;
  await db.prepare(SCHEMA).run();
  const stmt = db.prepare(
    `INSERT INTO price_changes (slug, product, plan, basis, unit, old_amount, new_amount, detected, vendor_url, archive_url, archive_day)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(slug) DO UPDATE SET
       product = excluded.product, plan = excluded.plan, basis = excluded.basis, unit = excluded.unit,
       old_amount = excluded.old_amount, new_amount = excluded.new_amount, detected = excluded.detected,
       vendor_url = excluded.vendor_url, archive_url = excluded.archive_url, archive_day = excluded.archive_day`,
  );
  await db.batch(changes.map((change) => stmt.bind(
    change.slug, change.product, change.plan, change.basis, change.unit, change.oldAmount, change.newAmount,
    change.detected, change.vendorUrl, change.archiveUrl, change.archiveDay,
  )));
}

export async function listPriceChanges(env: Env): Promise<PriceChange[]> {
  const proven = provenChanges();
  const db = d1(env);
  if (!db) return proven;
  await rememberChanges(env, proven);
  const { results } = await db.prepare(
    'SELECT slug, product, plan, basis, unit, old_amount, new_amount, detected, vendor_url, archive_url, archive_day FROM price_changes ORDER BY detected DESC, product, plan, basis',
  ).all<Record<string, unknown>>();
  return (results ?? []).map(row);
}

function figure(change: PriceChange, amount: number): string {
  const text = moneyText(amount);
  return change.unit === 'month' ? `${text}/month` : text;
}

export function changeLine(change: PriceChange): string {
  const basis = change.basis === 'yearly' ? 'billed yearly' : 'billed monthly';
  return `${change.product} ${change.plan} ${basis} was ${figure(change, change.oldAmount)} on ${change.archiveDay} and is ${figure(change, change.newAmount)}, detected ${change.detected}`;
}
