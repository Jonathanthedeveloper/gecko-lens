// Shapes returned by the Gecko Lens proxy (../../proxy/src). Keep in sync.
export type Level = 'red' | 'amber' | 'green' | 'unknown'

export type Verdict = 'avoid' | 'caution' | 'ok'

export interface Reason {
  id: string
  level: Level
  title: string
  detail: string
}

export interface ScanResult {
  mint: string
  name: string
  symbol: string
  decimals: number | null
  imageUrl: string | null
  priceUsd: number | null
  change24hPct: number | null
  fdvUsd: number | null
  marketCapUsd: number | null
  liquidityUsd: number | null
  volume24hUsd: number | null
  holderCount: number | null
  poolAgeHours: number | null
  topPool: { address: string; name: string; dex: string } | null
  /** Ownership numbers that alerts compare between checks (null = not reported). */
  risk?: { devHoldingPct: number | null; largestHolderPct: number | null; holderCount: number | null }
  verdict: Verdict
  score: number
  reasons: Reason[]
  chart: [number, number][]
  socials: { website?: string; twitter?: string; telegram?: string }
  plan: 'analyst' | 'demo'
  fetchedAt: string
  attribution: { text: string; url: string }
}
