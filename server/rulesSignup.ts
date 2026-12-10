import { isCrawler } from '../shared/crawler';
import { parseEmail, parseWatch } from '../shared/rulesWatch';
import { d1 } from './auth/env';
import type { Env } from './util';

export interface SignupResult {
  status: number;
  error?: string;
}

/** Stores the email and logs rules_signup with human or crawler. The event does not store the email. */
export async function saveRulesSignup(request: Request, env: Env, emailRaw: string, watchRaw: string): Promise<SignupResult> {
  const email = parseEmail(emailRaw);
  const target = parseWatch(watchRaw);
  if (!email) return { status: 400, error: 'Enter an email address.' };
  if (!target) return { status: 400, error: 'Enter one CFR part or one agency.' };
  const db = d1(env);
  if (!db) return { status: 503, error: 'Signup is unavailable.' };
  const kind = isCrawler(request.headers.get('user-agent')) ? 'crawler' : 'human';
  const existing = await db.prepare('SELECT id FROM rules_signups WHERE email = ?1 AND target = ?2').bind(email, target).first<{ id: string }>();
  if (existing) return { status: 200 };
  const now = new Date().toISOString();
  await db.prepare('INSERT INTO rules_signups (id, email, target, kind, created_at) VALUES (?1, ?2, ?3, ?4, ?5)').bind(crypto.randomUUID(), email, target, kind, now).run();
  await db.prepare(`INSERT INTO events (id, name, props_json, created_at, subject_key) VALUES (?1, 'rules_signup', ?2, ?3, ?4)`).bind(crypto.randomUUID(), JSON.stringify({ kind }), now, null).run();
  return { status: 200 };
}
