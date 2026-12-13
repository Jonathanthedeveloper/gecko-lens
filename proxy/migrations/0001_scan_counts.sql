-- Anonymous per-token, per-day scan counters. No wallet addresses, IPs or user ids are stored.
-- Apply: npx wrangler d1 migrations apply gecko-lens
CREATE TABLE IF NOT EXISTS scan_counts (
  mint TEXT NOT NULL,
  day  TEXT NOT NULL, -- UTC date, YYYY-MM-DD
  n    INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (mint, day)
);
CREATE INDEX IF NOT EXISTS scan_counts_day ON scan_counts (day, n DESC);
