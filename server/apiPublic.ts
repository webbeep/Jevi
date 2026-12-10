import { sha256Hex } from './auth/crypto';
import { d1 } from './auth/env';
import { parseEmail } from '../shared/rulesWatch';
import { isCrawler } from '../shared/crawler';
import type { Env } from './util';

/** Our own checks. They are not a public caller and are not a signup. */
export function isZoCaller(request: Request): boolean {
  const ua = (request.headers.get('user-agent') || '').toLowerCase();
  if (ua.includes('zo-')) return true;
  if (request.headers.get('x-zo-bench') || request.headers.get('x-zo-test-token')) return true;
  return false;
}

/** One row per hashed address. The raw address is not stored. */
export async function noteApiCaller(request: Request, env: Env): Promise<void> {
  if (isZoCaller(request) || isCrawler(request.headers.get('user-agent'))) return;
  const ip = request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || '';
  if (!ip) return;
  const db = d1(env);
  if (!db) return;
  const ipHash = await sha256Hex(`api-caller:${ip}`);
  const now = new Date().toISOString();
  try {
    await db.prepare('INSERT INTO api_callers (id, ip_hash, created_at) VALUES (?1, ?2, ?3)').bind(crypto.randomUUID(), ipHash, now).run();
  } catch {
    // A repeat caller hits the unique hash. A missing table does not fail the answer.
  }
}

export async function saveApiWaitlist(request: Request, env: Env, emailRaw: string): Promise<{ status: number; error?: string }> {
  const email = parseEmail(emailRaw);
  if (!email) return { status: 400, error: 'Enter an email address.' };
  const db = d1(env);
  if (!db) return { status: 503, error: 'The waitlist is unavailable.' };
  const kind = isCrawler(request.headers.get('user-agent')) ? 'crawler' : 'human';
  const now = new Date().toISOString();
  try {
    const existing = await db.prepare('SELECT id FROM api_waitlist WHERE email = ?1').bind(email).first<{ id: string }>();
    if (existing) return { status: 200 };
    await db.prepare('INSERT INTO api_waitlist (id, email, kind, created_at) VALUES (?1, ?2, ?3, ?4)').bind(crypto.randomUUID(), email, kind, now).run();
  } catch {
    return { status: 503, error: 'The waitlist is unavailable.' };
  }
  return { status: 200 };
}
