import type { Verdict } from '@/features/token/types'
import type { SavedToken } from '@/features/watchlist/types'
import type { Baseline, PriceAlert, PriceSnapshot } from './types'

const VERDICT_WORD: Record<Verdict, string> = { avoid: 'AVOID', caution: 'CAUTION', ok: 'LOOKS OK' }
const RANK: Record<Verdict, number> = { ok: 0, caution: 1, avoid: 2 }

/** Liquidity falling this much from its peak is treated as a pull (rug), whatever the price did. */
export const LIQUIDITY_PULL_PCT = 50

function fmtUsd(n: number) {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `$${(n / 1_000).toFixed(1)}k`
  return `$${n.toFixed(0)}`
}

function fmtPct(n: number) {
  return `${n > 0 ? '+' : ''}${n.toFixed(Math.abs(n) >= 10 ? 0 : 1)}%`
}

/**
 * Compares fresh prices (and optionally fresh verdicts) with each token's baseline.
 * Returns the alerts to fire and the next baselines. A baseline only moves when an alert fires
 * (or on first sighting), so slow drifts still trigger once they add up to the threshold.
 */
export function evaluateAlerts(input: {
  tokens: SavedToken[]
  prices: Record<string, PriceSnapshot | undefined>
  baselines: Record<string, Baseline | undefined>
  thresholdPct: number
  verdicts?: Record<string, Verdict | undefined>
  now?: number
}): { alerts: PriceAlert[]; baselines: Record<string, Baseline> } {
  const { tokens, prices, thresholdPct, verdicts = {}, now = Date.now() } = input
  const next: Record<string, Baseline> = {}
  const alerts: PriceAlert[] = []

  for (const t of tokens) {
    const price = prices[t.mint]?.priceUsd
    const prev = input.baselines[t.mint]
    const verdict = verdicts[t.mint]
    const liq = prices[t.mint]?.liquidityUsd
    const liquidityUsd = liq != null && liq > 0 ? liq : undefined

    if (price == null || !(price > 0)) {
      if (prev) next[t.mint] = prev
      continue
    }
    if (!prev) {
      next[t.mint] = { priceUsd: price, verdict: verdict ?? t.verdict, liquidityUsd, at: now }
      continue
    }

    let base = prev
    if (liquidityUsd != null) {
      if (prev.liquidityUsd == null || liquidityUsd > prev.liquidityUsd) {
        // Track the high-water mark so a pull is measured from the peak, not from the last dip.
        base = { ...base, liquidityUsd }
      } else {
        const drop = ((prev.liquidityUsd - liquidityUsd) / prev.liquidityUsd) * 100
        if (drop >= LIQUIDITY_PULL_PCT) {
          alerts.push({
            mint: t.mint,
            symbol: t.symbol,
            kind: 'liquidity',
            title: `${t.symbol} liquidity pulled: -${drop.toFixed(0)}%`,
            body: `Pool liquidity fell from ${fmtUsd(prev.liquidityUsd)} to ${fmtUsd(liquidityUsd)}. This is what a rug looks like. Tap to check.`,
          })
          base = { ...base, liquidityUsd, at: now }
        }
      }
    }
    const move = ((price - prev.priceUsd) / prev.priceUsd) * 100
    if (Math.abs(move) >= thresholdPct) {
      const up = move > 0
      alerts.push({
        mint: t.mint,
        symbol: t.symbol,
        kind: up ? 'pump' : 'dump',
        title: `${t.symbol} ${up ? 'up' : 'down'} ${fmtPct(move)}`,
        body: up
          ? `Moved ${fmtPct(move)} since your last alert. Re-check the verdict before adding more.`
          : `Dropped ${fmtPct(move)} since your last alert. Tap to see if the risk signals changed.`,
      })
      base = { ...base, priceUsd: price, at: now }
    }

    const was = prev.verdict ?? t.verdict
    if (verdict && verdict !== was) {
      const worse = RANK[verdict] > RANK[was]
      alerts.push({
        mint: t.mint,
        symbol: t.symbol,
        kind: 'verdict',
        title: `${t.symbol} verdict: ${VERDICT_WORD[was]} → ${VERDICT_WORD[verdict]}`,
        body: worse
          ? 'New red flags in the on-chain data. Tap for details.'
          : 'Risk signals improved. Tap for details.',
      })
      base = { ...base, verdict, at: now }
    }
    next[t.mint] = base
  }
  return { alerts, baselines: next }
}
