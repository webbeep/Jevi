import { moneyText } from '../shared/pricePage';
import type { ChangeKind, PriceChange } from '../shared/priceChange';
import { d1 } from './auth/env';
import { factChanges } from './planFactProof';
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
  archive_day TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'amount',
  sentence TEXT NOT NULL DEFAULT '',
  hero TEXT NOT NULL DEFAULT ''
)`;

const ADD_COLUMNS = [
  `ALTER TABLE price_changes ADD COLUMN kind TEXT NOT NULL DEFAULT 'amount'`,
  `ALTER TABLE price_changes ADD COLUMN sentence TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE price_changes ADD COLUMN hero TEXT NOT NULL DEFAULT ''`,
];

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
    kind: kindOf(record.kind),
    sentence: String(record.sentence ?? ''),
    hero: String(record.hero ?? ''),
    asks: [],
    livePhrase: '',
  };
}

function kindOf(value: unknown): ChangeKind {
  if (value === 'limit' || value === 'basis' || value === 'free' || value === 'amount') return value;
  return 'amount';
}

/** Write the re-verify diffs. Does not delete a change that a later read no longer lists. */
export async function rememberChanges(env: Env, changes: readonly PriceChange[]): Promise<void> {
  const db = d1(env);
  if (!db || !changes.length) return;
  await db.prepare(SCHEMA).run();
  for (const sql of ADD_COLUMNS) {
    try {
      await db.prepare(sql).run();
    } catch {
      // The column is already there.
    }
  }
  const stmt = db.prepare(
    `INSERT INTO price_changes (slug, product, plan, basis, unit, old_amount, new_amount, detected, vendor_url, archive_url, archive_day, kind, sentence, hero)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(slug) DO UPDATE SET
       product = excluded.product, plan = excluded.plan, basis = excluded.basis, unit = excluded.unit,
       old_amount = excluded.old_amount, new_amount = excluded.new_amount, detected = excluded.detected,
       vendor_url = excluded.vendor_url, archive_url = excluded.archive_url, archive_day = excluded.archive_day,
       kind = excluded.kind, sentence = excluded.sentence, hero = excluded.hero`,
  );
  await db.batch(changes.map((change) => stmt.bind(
    change.slug, change.product, change.plan, change.basis, change.unit, change.oldAmount, change.newAmount,
    change.detected, change.vendorUrl, change.archiveUrl, change.archiveDay, change.kind, change.sentence, change.hero,
  )));
}

export function ledgerChanges(): PriceChange[] {
  return [...factChanges(), ...provenChanges()];
}

export async function listPriceChanges(env: Env): Promise<PriceChange[]> {
  const proven = ledgerChanges();
  const db = d1(env);
  if (!db) return proven;
  await rememberChanges(env, proven);
  const { results } = await db.prepare(
    'SELECT slug, product, plan, basis, unit, old_amount, new_amount, detected, vendor_url, archive_url, archive_day, kind, sentence, hero FROM price_changes ORDER BY detected DESC, product, plan',
  ).all<Record<string, unknown>>();
  const stored = new Map(proven.map((change) => [change.slug, change]));
  return (results ?? []).map((record) => {
    const parsed = row(record);
    const source = stored.get(parsed.slug);
    return source ? { ...parsed, asks: source.asks, livePhrase: source.livePhrase, sentence: source.sentence || parsed.sentence } : parsed;
  });
}

/** Re-read the top vendor pages on the daily free cron. A row stays only when its live phrase is still on the page. */
export async function reverifyTopVendors(env: Env): Promise<number> {
  const changes = ledgerChanges();
  const urls = [...new Set(changes.map((change) => change.vendorUrl))].slice(0, 8);
  let held = 0;
  for (const url of urls) {
    try {
      const res = await fetch(url, {
        headers: { accept: 'text/html', 'user-agent': 'Mozilla/5.0 (compatible; zo-watch/1.0)' },
        redirect: 'follow',
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) continue;
      const text = (await res.text()).replace(/<[^>]+>/g, ' ').replace(/,/g, '').toLowerCase();
      const mine = changes.filter((change) => change.vendorUrl === url && change.livePhrase);
      if (mine.length && mine.every((change) => text.includes(change.livePhrase.replace(/,/g, '').toLowerCase()))) held += 1;
    } catch {
      // A failed read does not rewrite the ledger.
    }
  }
  return held;
}

function figure(change: PriceChange, amount: number): string {
  const text = moneyText(amount);
  return change.unit === 'month' ? `${text}/month` : text;
}

export function changeLine(change: PriceChange): string {
  if (change.sentence) return change.sentence;
  const basis = change.basis === 'yearly' ? 'billed yearly' : 'billed monthly';
  return `${change.product} ${change.plan} ${basis} was ${figure(change, change.oldAmount)} on ${change.archiveDay} and is ${figure(change, change.newAmount)}, detected ${change.detected}`;
}
