/**
 * "Check my product" notes. A row is the product name someone typed.
 * Nothing here sends mail or contacts anyone.
 */

import { d1 } from './auth/env';
import type { Env } from './util';

const REQUESTS = `CREATE TABLE IF NOT EXISTS check_requests (
  id TEXT PRIMARY KEY NOT NULL,
  product TEXT NOT NULL,
  created_at TEXT NOT NULL
)`;

export function cleanCheckProduct(value: string): string | undefined {
  const product = value.replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
  if (product.length < 2) return undefined;
  return product;
}

export async function saveCheckRequest(env: Env, product: string): Promise<boolean> {
  const db = d1(env);
  const clean = cleanCheckProduct(product);
  if (!db || !clean) return false;
  await db.prepare(REQUESTS).bind().run();
  await db.prepare(
    `INSERT INTO check_requests (id, product, created_at) VALUES (?1, ?2, ?3)`,
  ).bind(crypto.randomUUID(), clean, new Date().toISOString()).run();
  return true;
}

export async function checkRequestCount(env: Env): Promise<number> {
  const db = d1(env);
  if (!db) return 0;
  try {
    await db.prepare(REQUESTS).bind().run();
    const row = await db.prepare(`SELECT COUNT(*) AS n FROM check_requests`).bind().first<{ n: number }>();
    return Number(row?.n ?? 0);
  } catch {
    return 0;
  }
}
