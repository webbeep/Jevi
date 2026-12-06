/**
 * Demand for the public price file. A request stores an email and an optional
 * use case. Nothing here sends mail.
 */

import { d1 } from './auth/env';
import type { Env } from './util';

const REQUESTS = `CREATE TABLE IF NOT EXISTS data_access (
  id TEXT PRIMARY KEY NOT NULL,
  email TEXT NOT NULL,
  use_case TEXT,
  created_at TEXT NOT NULL
)`;

const FETCHES = `CREATE TABLE IF NOT EXISTS data_fetches (
  kind TEXT NOT NULL,
  subject TEXT NOT NULL,
  hits INTEGER NOT NULL,
  PRIMARY KEY (kind, subject)
)`;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function cleanAccessEmail(value: string): string | undefined {
  const email = value.trim().toLowerCase().slice(0, 120);
  if (!EMAIL.test(email)) return undefined;
  return email;
}

export function cleanUseCase(value: string): string | null {
  const text = value.replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 280);
  return text || null;
}

export async function saveAccessRequest(env: Env, email: string, useCase: string | null): Promise<boolean> {
  const db = d1(env);
  const clean = cleanAccessEmail(email);
  if (!db || !clean) return false;
  await db.prepare(REQUESTS).bind().run();
  await db.prepare(
    `INSERT INTO data_access (id, email, use_case, created_at) VALUES (?1, ?2, ?3, ?4)`,
  ).bind(crypto.randomUUID(), clean, useCase, new Date().toISOString()).run();
  return true;
}

export async function noteDataFetch(env: Env, kind: 'crawler' | 'human', subject: string): Promise<void> {
  const db = d1(env);
  if (!db || !subject) return;
  try {
    await db.prepare(FETCHES).bind().run();
    await db.prepare(
      `INSERT INTO data_fetches (kind, subject, hits) VALUES (?1, ?2, 1)
       ON CONFLICT(kind, subject) DO UPDATE SET hits = hits + 1`,
    ).bind(kind, subject.slice(0, 32)).run();
  } catch {
    /* a count is not worth failing the file */
  }
}

export interface DataProbeCounts {
  requests: number;
  crawlerHits: number;
  humanHits: number;
  distinctHumans: number;
}

export async function dataProbeCounts(env: Env): Promise<DataProbeCounts> {
  const empty = { requests: 0, crawlerHits: 0, humanHits: 0, distinctHumans: 0 };
  const db = d1(env);
  if (!db) return empty;
  try {
    const requests = await db.prepare(`SELECT COUNT(*) AS n FROM data_access`).bind().first<{ n: number }>();
    const crawler = await db.prepare(`SELECT COALESCE(SUM(hits), 0) AS n FROM data_fetches WHERE kind = 'crawler'`).bind().first<{ n: number }>();
    const human = await db.prepare(`SELECT COALESCE(SUM(hits), 0) AS n FROM data_fetches WHERE kind = 'human'`).bind().first<{ n: number }>();
    const distinct = await db.prepare(`SELECT COUNT(*) AS n FROM data_fetches WHERE kind = 'human' AND subject != 'anon'`).bind().first<{ n: number }>();
    return {
      requests: Number(requests?.n ?? 0),
      crawlerHits: Number(crawler?.n ?? 0),
      humanHits: Number(human?.n ?? 0),
      distinctHumans: Number(distinct?.n ?? 0),
    };
  } catch {
    return empty;
  }
}
