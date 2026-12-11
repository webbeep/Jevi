CREATE TABLE IF NOT EXISTS rules_signups (
  id TEXT PRIMARY KEY NOT NULL,
  email TEXT NOT NULL,
  target TEXT NOT NULL,
  kind TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS rules_signups_email_target ON rules_signups (email, target);
