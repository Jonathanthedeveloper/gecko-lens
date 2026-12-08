// Shapes returned by the Gecko Lens proxy (../proxy/src). Keep in sync.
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
  verdict: Verdict
  score: number
  reasons: Reason[]
  chart: [number, number][]
  socials: { website?: string; twitter?: string; telegram?: string }
  plan: 'analyst' | 'demo'
  fetchedAt: string
  attribution: { text: string; url: string }
}

export interface Candidate {
  mint: string
  name: string
  symbol: string
  imageUrl: string | null
  liquidityUsd: number | null
}

export interface SeekerStatus {
  address: string
  genesis: { holds: boolean; mint?: string; memberNumber?: string }
  skr: { balance: number }
  perks: string[]
}

/** Jupiter Swap API v1 quote (subset of @jup-ag/api QuoteResponse; passed back unchanged to /v1/swap/build). */
export interface SwapQuote {
  inputMint: string
  outputMint: string
  inAmount: string
  outAmount: string
  priceImpactPct: string
  slippageBps: number
  routePlan: { swapInfo: { label?: string } }[]
  [key: string]: unknown
}
