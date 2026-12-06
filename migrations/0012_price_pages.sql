CREATE TABLE IF NOT EXISTS price_pages (
  slug TEXT PRIMARY KEY NOT NULL,
  product TEXT NOT NULL,
  plan TEXT NOT NULL,
  amount REAL NOT NULL,
  period TEXT NOT NULL,
  vendor_url TEXT NOT NULL,
  checked TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS price_landings (
  ref TEXT NOT NULL,
  subject TEXT NOT NULL,
  PRIMARY KEY (ref, subject)
);

CREATE TABLE IF NOT EXISTS crawler_counts (
  bot TEXT PRIMARY KEY NOT NULL,
  hits INTEGER NOT NULL
);
