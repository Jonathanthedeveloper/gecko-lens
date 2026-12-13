// Anonymous per-token scan counters (D1). Counting is best-effort and never blocks or fails a request.
export interface ScanCountDb {
  prepare(sql: string): { bind(...values: unknown[]): { run(): Promise<unknown> } }
}

/** UTC day key, e.g. "2026-12-13". */
export const dayKey = (d = new Date()) => d.toISOString().slice(0, 10)

export function countScan(
  db: ScanCountDb | undefined,
  mint: string,
  ctx?: { waitUntil(p: Promise<unknown>): void },
  day = dayKey(),
) {
  if (!db) return
  const run = db
    .prepare('INSERT INTO scan_counts (mint, day, n) VALUES (?, ?, 1) ON CONFLICT (mint, day) DO UPDATE SET n = n + 1')
    .bind(mint, day)
    .run()
    .catch(() => {})
  ctx?.waitUntil(run)
}
