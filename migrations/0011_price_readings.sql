-- Latest reading of a vendor page. The question is not stored.
CREATE TABLE IF NOT EXISTS price_readings (
  vendor_url TEXT NOT NULL,
  plan TEXT NOT NULL,
  latest_price REAL,
  latest_at TEXT,
  PRIMARY KEY (vendor_url, plan)
);
