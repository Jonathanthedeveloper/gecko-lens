import type { Verdict } from '@/features/token/types'

export interface Holding {
  mint: string
  amount: number
  rawAmount: string
  decimals: number
  priceUsd: number | null
  valueUsd: number | null
  name: string | null
  symbol: string | null
  imageUrl: string | null
  verdict: Verdict | null
  score: number | null
  topFlag: string | null
}

/** GET /v1/wallet/:owner/health */
export interface WalletHealth {
  owner: string
  sol: { amount: number; valueUsd: number | null }
  totalUsd: number
  atRiskUsd: number
  holdings: Holding[]
  /** Tokens with a balance but no market on CoinGecko: often dead or scam airdrops. */
  unpriced: number
  counts: { avoid: number; caution: number; ok: number; unchecked: number }
}

export interface TokenBalance {
  rawAmount: string
  decimals: number
  amount: number
}
