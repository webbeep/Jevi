-- A free price watch. The device is the anonymous zo_dev id. Creating one does not count as an ask.
CREATE TABLE IF NOT EXISTS price_watches (
  id TEXT PRIMARY KEY NOT NULL,
  device_key TEXT NOT NULL,
  subject_key TEXT NOT NULL,
  label TEXT NOT NULL,
  query TEXT NOT NULL,
  origin TEXT NOT NULL,
  price REAL NOT NULL,
  currency TEXT NOT NULL,
  quote TEXT,
  channel TEXT NOT NULL,
  email TEXT,
  push_json TEXT,
  created_at TEXT NOT NULL,
  alerted_at TEXT,
  checked_at TEXT,
  UNIQUE (device_key, subject_key)
);

CREATE INDEX IF NOT EXISTS price_watches_subject_idx ON price_watches (subject_key);
CREATE INDEX IF NOT EXISTS price_watches_quote_idx ON price_watches (quote);

-- The browser-notification signing key. Generated once, then reused.
CREATE TABLE IF NOT EXISTS app_secret (
  name TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);
