CREATE TABLE IF NOT EXISTS data_access (
  id TEXT PRIMARY KEY NOT NULL,
  email TEXT NOT NULL,
  use_case TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS data_fetches (
  kind TEXT NOT NULL,
  subject TEXT NOT NULL,
  hits INTEGER NOT NULL,
  PRIMARY KEY (kind, subject)
);
