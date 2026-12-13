import type { Verdict } from '@/features/token/types'

export interface PriceSnapshot {
  priceUsd: number | null
  change24hPct: number | null
  liquidityUsd?: number | null
}

/** Ownership numbers from a fresh scan (see ScanResult.risk). */
export interface RiskSnapshot {
  devHoldingPct: number | null
  largestHolderPct: number | null
  holderCount: number | null
}

/** What the last alert (or first sighting) recorded for a token; moves are measured from here. */
export interface Baseline {
  priceUsd: number
  verdict?: Verdict
  /** Highest pool liquidity seen since the last liquidity alert; a sharp fall from here is a pull. */
  liquidityUsd?: number
  /** Highest developer share seen since the last "developer sold" alert. */
  devHoldingPct?: number
  /** Highest single-wallet share seen since the last "large holder dumped" alert. */
  largestHolderPct?: number
  /** Highest holder count seen since the last "holders leaving" alert. */
  holderCount?: number
  at: number
}

export interface PriceAlert {
  mint: string
  symbol: string
  kind: 'pump' | 'dump' | 'verdict' | 'liquidity' | 'developer' | 'whale' | 'holders'
  title: string
  body: string
}
