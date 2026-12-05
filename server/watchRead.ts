/**
 * Daily reread of a vendor page a device asked to watch.
 * The search that found the price is not part of this path.
 */

import { priceNearPlan } from '../shared/deviceWatch';
import { safeEqual } from './auth/crypto';
import { d1 } from './auth/env';
import type { Env } from './util';

/** The daily worker sends X-Zo-Watch. A missing secret never matches. */
export function watchCronAuthorized(header: string | null, secret: string | undefined): boolean {
  if (!secret) return false;
  return safeEqual(header ?? '', secret);
}

const DDL = `CREATE TABLE IF NOT EXISTS price_readings (
  vendor_url TEXT NOT NULL,
  plan TEXT NOT NULL,
  latest_price REAL,
  latest_at TEXT,
  PRIMARY KEY (vendor_url, plan)
)`;

const CAP = 20;

async function ready(env: Env): Promise<boolean> {
  const db = d1(env);
  if (!db) return false;
  await db.prepare(DDL).bind().run();
  return true;
}

export async function rememberReading(env: Env, url: string, plan: string): Promise<void> {
  const db = d1(env);
  if (!db || !(await ready(env))) return;
  await db.prepare(
    `INSERT INTO price_readings (vendor_url, plan, latest_price, latest_at) VALUES (?1, ?2, NULL, NULL)
     ON CONFLICT(vendor_url, plan) DO NOTHING`,
  ).bind(url, plan).run();
}

export async function readingFor(env: Env, url: string, plan: string): Promise<{ price: number; at: string } | null> {
  const db = d1(env);
  if (!db) return null;
  try {
    const row = await db.prepare(
      `SELECT latest_price, latest_at FROM price_readings WHERE vendor_url = ?1 AND plan = ?2`,
    ).bind(url, plan).first<{ latest_price: number | null; latest_at: string | null }>();
    if (!row || row.latest_price == null || !row.latest_at) return null;
    const price = Number(row.latest_price);
    if (!Number.isFinite(price)) return null;
    return { price, at: row.latest_at };
  } catch {
    return null;
  }
}

async function readVendor(url: string, plan: string): Promise<number | undefined> {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return undefined;
    const res = await fetch(parsed, {
      headers: { accept: 'text/html', 'user-agent': 'Mozilla/5.0 (compatible; zo-watch/1.0)' },
      signal: AbortSignal.timeout(8000),
      redirect: 'follow',
    });
    if (!res.ok) return undefined;
    const html = (await res.text()).slice(0, 400_000);
    return priceNearPlan(html, plan);
  } catch {
    return undefined;
  }
}

const DAY_MS = 20 * 60 * 60 * 1000;

/** Reread one vendor page when the last reading is missing or a day old. */
export async function rereadIfDue(env: Env, url: string, plan: string): Promise<{ price: number; at: string } | null> {
  const db = d1(env);
  if (!db || !(await ready(env))) return null;
  const current = await readingFor(env, url, plan);
  if (current && Date.now() - Date.parse(current.at) < DAY_MS) return current;
  const price = await readVendor(url, plan);
  if (price == null) return current;
  const at = new Date().toISOString();
  await db.prepare(
    `INSERT INTO price_readings (vendor_url, plan, latest_price, latest_at) VALUES (?1, ?2, ?3, ?4)
     ON CONFLICT(vendor_url, plan) DO UPDATE SET latest_price = excluded.latest_price, latest_at = excluded.latest_at`,
  ).bind(url, plan, price, at).run();
  return { price, at };
}

/** Reread up to twenty vendor pages. Called by the daily schedule, not by a search. */
export async function rereadWatches(env: Env): Promise<number> {
  const db = d1(env);
  if (!db || !(await ready(env))) return 0;
  const listed = await db.prepare(
    `SELECT vendor_url, plan FROM price_readings LIMIT ?1`,
  ).bind(CAP).all<{ vendor_url: string; plan: string }>();
  let updated = 0;
  for (const row of listed.results ?? []) {
    const price = await readVendor(row.vendor_url, row.plan);
    if (price == null) continue;
    await db.prepare(
      `UPDATE price_readings SET latest_price = ?1, latest_at = ?2 WHERE vendor_url = ?3 AND plan = ?4`,
    ).bind(price, new Date().toISOString(), row.vendor_url, row.plan).run();
    updated += 1;
  }
  return updated;
}
