import type { Verdict } from '@/features/token/types'

/** A freshly launched Solana pool with a verdict, from GET /v1/radar. */
export interface RadarItem {
  mint: string
  name: string
  symbol: string
  imageUrl: string | null
  poolName: string
  dex: string | null
  createdAt: string
  ageMinutes: number
  liquidityUsd: number | null
  volume24hUsd: number | null
  verdict: Verdict
  score: number
  topFlag: string | null
}

export interface Radar {
  items: RadarItem[]
  counts: { avoid: number; caution: number; ok: number }
  page: number
  /** False on the last page the proxy can serve. */
  hasMore: boolean
  fetchedAt: string
}
