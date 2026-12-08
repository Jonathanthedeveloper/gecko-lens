import type { Verdict } from '@/features/token/types'

export interface PriceSnapshot {
  priceUsd: number | null
  change24hPct: number | null
}

/** What the last alert (or first sighting) recorded for a token; moves are measured from here. */
export interface Baseline {
  priceUsd: number
  verdict?: Verdict
  at: number
}

export interface PriceAlert {
  mint: string
  symbol: string
  kind: 'pump' | 'dump' | 'verdict'
  title: string
  body: string
}
