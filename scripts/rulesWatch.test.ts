import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { saveRulesSignup } from '../server/rulesSignup.ts';
import type { Env } from '../server/util.ts';
import { parseEmail, parseWatch } from '../shared/rulesWatch.ts';
import { d1Prepare } from './d1mem.ts';

test('a watch is one CFR part or one agency', () => {
  assert.equal(parseWatch('9 CFR 11'), '9 CFR 11');
  assert.equal(parseWatch('21 CFR part 1308'), '21 CFR 1308');
  assert.equal(parseWatch('40 CFR 721.12151'), '40 CFR 721.12151');
  assert.equal(parseWatch('DEA'), 'DEA');
  assert.equal(parseWatch('Drug Enforcement Administration'), 'Drug Enforcement Administration');
  assert.equal(parseWatch('DEA and FDA'), undefined);
  assert.equal(parseWatch('9 CFR 11, 21 CFR 1308'), undefined);
  assert.equal(parseWatch(''), undefined);
  assert.equal(parseEmail('Person@Example.com'), 'person@example.com');
  assert.equal(parseEmail('not an email'), undefined);
});

test('a signup stores the email and logs the kind without the address', async () => {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE rules_signups (
      id TEXT PRIMARY KEY NOT NULL,
      email TEXT NOT NULL,
      target TEXT NOT NULL,
      kind TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE events (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      props_json TEXT,
      created_at TEXT NOT NULL,
      subject_key TEXT
    );
  `);
  const env = { DB: { prepare: (sql: string) => d1Prepare(db, sql) } } as unknown as Env;
  const request = new Request('https://zo.fyi/rules', { method: 'POST', headers: { 'user-agent': 'Mozilla/5.0' } });
  const saved = await saveRulesSignup(request, env, 'person@example.com', '9 CFR 11');
  assert.equal(saved.status, 200);
  const row = db.prepare('SELECT email, target, kind FROM rules_signups').get() as { email: string; target: string; kind: string };
  assert.equal(row.email, 'person@example.com');
  assert.equal(row.target, '9 CFR 11');
  assert.equal(row.kind, 'human');
  const event = db.prepare('SELECT name, props_json FROM events').get() as { name: string; props_json: string };
  assert.equal(event.name, 'rules_signup');
  assert.equal(event.props_json, '{"kind":"human"}');
  assert.equal(event.props_json.includes('example.com'), false);
  const again = await saveRulesSignup(request, env, 'person@example.com', '9 CFR 11');
  assert.equal(again.status, 200);
  assert.equal((db.prepare('SELECT COUNT(*) AS n FROM rules_signups').get() as { n: number }).n, 1);
  assert.equal((db.prepare('SELECT COUNT(*) AS n FROM events').get() as { n: number }).n, 1);
  const bot = new Request('https://zo.fyi/rules', { method: 'POST', headers: { 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1)' } });
  await saveRulesSignup(bot, env, 'bot@example.com', 'DEA');
  const kinds = db.prepare("SELECT kind FROM rules_signups WHERE email = 'bot@example.com'").get() as { kind: string };
  assert.equal(kinds.kind, 'crawler');
});
