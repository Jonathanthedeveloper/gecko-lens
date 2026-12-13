import type { SavedToken } from '@/features/watchlist/types'
import type { Holding } from './types'

/** Holdings worth at least this much are watched by alerts; smaller ones are noise. */
export const MIN_HELD_USD = 5
export const MAX_HELD = 15

/** The wallet's biggest positions as alert-able tokens (largest first), skipping dust and unpriced tokens. */
export function heldTokensFrom(holdings: Holding[], now = Date.now()): SavedToken[] {
  return holdings
    .filter((h) => (h.valueUsd ?? 0) >= MIN_HELD_USD)
    .sort((a, b) => (b.valueUsd ?? 0) - (a.valueUsd ?? 0))
    .slice(0, MAX_HELD)
    .map((h) => ({
      mint: h.mint,
      name: h.name ?? h.symbol ?? h.mint,
      symbol: h.symbol?.replace(/^\$/, '') || `${h.mint.slice(0, 4)}…`,
      imageUrl: h.imageUrl,
      verdict: h.verdict ?? 'ok',
      score: h.score ?? undefined,
      savedAt: now,
    }))
}
