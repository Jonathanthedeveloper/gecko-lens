import type { Verdict } from '@/features/token/types'
import type { SavedToken } from '@/features/watchlist/types'
import type { Baseline, PriceAlert, PriceSnapshot, RiskSnapshot } from './types'

const VERDICT_WORD: Record<Verdict, string> = { avoid: 'AVOID', caution: 'CAUTION', ok: 'LOOKS OK' }
const RANK: Record<Verdict, number> = { ok: 0, caution: 1, avoid: 2 }

/** Liquidity falling this much from its peak is treated as a pull (rug), whatever the price did. */
export const LIQUIDITY_PULL_PCT = 50

/**
 * Which tokens to re-scan this run: least recently checked first (so a long list gets covered over several
 * runs instead of the same few every time), riskiest first among equals.
 */
export function pickRechecks<T extends { mint: string; verdict: Verdict }>(
  tokens: T[],
  checkedAt: Record<string, number | undefined>,
  limit: number,
): T[] {
  return [...tokens]
    .sort((a, b) => (checkedAt[a.mint] ?? 0) - (checkedAt[b.mint] ?? 0) || RANK[b.verdict] - RANK[a.verdict])
    .slice(0, limit)
}

/** The developer's share has to fall by this fraction of its peak (and the peak be at least DEV_MIN_PCT). */
export const DEV_SOLD_FRACTION = 0.5
export const DEV_MIN_PCT = 1
/** The biggest non-pool wallet's share falls by this many percentage points (from at least WHALE_MIN_PCT). */
export const WHALE_DROP_POINTS = 5
export const WHALE_MIN_PCT = 5
/** Holder count falls by this much from its peak (tokens with at least HOLDERS_MIN holders). */
export const HOLDERS_DROP_PCT = 15
export const HOLDERS_MIN = 50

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
  /** Ownership numbers from fresh scans; tokens without one skip the developer / whale / holder checks. */
  risks?: Record<string, RiskSnapshot | undefined>
  now?: number
}): { alerts: PriceAlert[]; baselines: Record<string, Baseline> } {
  const { tokens, prices, thresholdPct, verdicts = {}, risks = {}, now = Date.now() } = input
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
      const r = risks[t.mint]
      next[t.mint] = {
        priceUsd: price,
        verdict: verdict ?? t.verdict,
        liquidityUsd,
        ...(r?.devHoldingPct != null && { devHoldingPct: r.devHoldingPct }),
        ...(r?.largestHolderPct != null && { largestHolderPct: r.largestHolderPct }),
        ...(r?.holderCount != null && { holderCount: r.holderCount }),
        at: now,
      }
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

    const risk = risks[t.mint]
    if (risk) {
      const dev = risk.devHoldingPct
      if (dev != null) {
        const peak = base.devHoldingPct
        if (peak == null || dev > peak) base = { ...base, devHoldingPct: dev }
        else if (peak >= DEV_MIN_PCT && peak - dev >= peak * DEV_SOLD_FRACTION) {
          alerts.push({
            mint: t.mint,
            symbol: t.symbol,
            kind: 'developer',
            title: `${t.symbol}: developer is selling`,
            body: `The developer's share fell from ${peak.toFixed(1)}% to ${dev.toFixed(1)}% of supply. Devs cashing out is often the start of a dump. Tap to check.`,
          })
          base = { ...base, devHoldingPct: dev, at: now }
        }
      }

      const whale = risk.largestHolderPct
      if (whale != null) {
        const peak = base.largestHolderPct
        if (peak == null || whale > peak) base = { ...base, largestHolderPct: whale }
        else if (peak >= WHALE_MIN_PCT && peak - whale >= WHALE_DROP_POINTS) {
          alerts.push({
            mint: t.mint,
            symbol: t.symbol,
            kind: 'whale',
            title: `${t.symbol}: biggest holder is selling`,
            body: `The largest wallet went from ${peak.toFixed(1)}% to ${whale.toFixed(1)}% of supply. Tap to see where the sell pressure stands.`,
          })
          base = { ...base, largestHolderPct: whale, at: now }
        }
      }

      const holders = risk.holderCount
      if (holders != null) {
        const peak = base.holderCount
        if (peak == null || holders > peak) base = { ...base, holderCount: holders }
        else if (peak >= HOLDERS_MIN && ((peak - holders) / peak) * 100 >= HOLDERS_DROP_PCT) {
          alerts.push({
            mint: t.mint,
            symbol: t.symbol,
            kind: 'holders',
            title: `${t.symbol}: holders are leaving`,
            body: `Holder count fell from ${peak.toLocaleString('en-US')} to ${holders.toLocaleString('en-US')}. Tap to check the risk signals.`,
          })
          base = { ...base, holderCount: holders, at: now }
        }
      }
    }
    next[t.mint] = base
  }
  return { alerts, baselines: next }
}
