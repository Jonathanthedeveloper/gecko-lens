import { describe, expect, it } from 'vitest'
import type { SavedToken } from '@/features/watchlist/types'
import { evaluateAlerts } from './logic'

const token = (mint: string, verdict: SavedToken['verdict'] = 'ok'): SavedToken => ({
  mint,
  name: mint,
  symbol: mint.toUpperCase(),
  imageUrl: null,
  verdict,
  savedAt: 0,
})

describe('evaluateAlerts', () => {
  it('records a baseline on first sighting without alerting', () => {
    const r = evaluateAlerts({
      tokens: [token('a')],
      prices: { a: { priceUsd: 1, change24hPct: 0 } },
      baselines: {},
      thresholdPct: 10,
      now: 5,
    })
    expect(r.alerts).toEqual([])
    expect(r.baselines.a).toEqual({ priceUsd: 1, verdict: 'ok', at: 5 })
  })

  it('fires a pump alert past the threshold and moves the baseline', () => {
    const r = evaluateAlerts({
      tokens: [token('a')],
      prices: { a: { priceUsd: 1.25, change24hPct: 0 } },
      baselines: { a: { priceUsd: 1, at: 0 } },
      thresholdPct: 20,
      now: 9,
    })
    expect(r.alerts).toHaveLength(1)
    expect(r.alerts[0].kind).toBe('pump')
    expect(r.alerts[0].title).toBe('A up +25%')
    expect(r.baselines.a.priceUsd).toBe(1.25)
  })

  it('does not move the baseline for small drifts, so they accumulate', () => {
    const base = { a: { priceUsd: 1, at: 0 } }
    const r1 = evaluateAlerts({
      tokens: [token('a')],
      prices: { a: { priceUsd: 0.92, change24hPct: 0 } },
      baselines: base,
      thresholdPct: 15,
    })
    expect(r1.alerts).toEqual([])
    expect(r1.baselines.a.priceUsd).toBe(1)
    const r2 = evaluateAlerts({
      tokens: [token('a')],
      prices: { a: { priceUsd: 0.8, change24hPct: 0 } },
      baselines: r1.baselines,
      thresholdPct: 15,
    })
    expect(r2.alerts[0].kind).toBe('dump')
  })

  it('alerts when the verdict gets worse', () => {
    const r = evaluateAlerts({
      tokens: [token('a', 'ok')],
      prices: { a: { priceUsd: 1, change24hPct: 0 } },
      baselines: { a: { priceUsd: 1, verdict: 'ok', at: 0 } },
      verdicts: { a: 'avoid' },
      thresholdPct: 20,
    })
    expect(r.alerts).toHaveLength(1)
    expect(r.alerts[0].title).toBe('A verdict: LOOKS OK → AVOID')
    expect(r.baselines.a.verdict).toBe('avoid')
  })

  it('keeps the old baseline when a price is missing', () => {
    const r = evaluateAlerts({
      tokens: [token('a')],
      prices: {},
      baselines: { a: { priceUsd: 2, at: 1 } },
      thresholdPct: 10,
    })
    expect(r.baselines.a).toEqual({ priceUsd: 2, at: 1 })
  })

  it('records liquidity on first sighting and tracks its peak', () => {
    const r1 = evaluateAlerts({
      tokens: [token('a')],
      prices: { a: { priceUsd: 1, change24hPct: 0, liquidityUsd: 100_000 } },
      baselines: {},
      thresholdPct: 50,
      now: 1,
    })
    expect(r1.baselines.a.liquidityUsd).toBe(100_000)
    const r2 = evaluateAlerts({
      tokens: [token('a')],
      prices: { a: { priceUsd: 1, change24hPct: 0, liquidityUsd: 150_000 } },
      baselines: r1.baselines,
      thresholdPct: 50,
    })
    expect(r2.alerts).toEqual([])
    expect(r2.baselines.a.liquidityUsd).toBe(150_000)
  })

  it('fires a liquidity-pull alert when liquidity halves, even if price holds', () => {
    const r = evaluateAlerts({
      tokens: [token('a')],
      prices: { a: { priceUsd: 1, change24hPct: 0, liquidityUsd: 20_000 } },
      baselines: { a: { priceUsd: 1, liquidityUsd: 100_000, at: 0 } },
      thresholdPct: 50,
      now: 7,
    })
    expect(r.alerts).toHaveLength(1)
    expect(r.alerts[0].kind).toBe('liquidity')
    expect(r.alerts[0].title).toBe('A liquidity pulled: -80%')
    expect(r.alerts[0].body).toContain('$100.0k to $20.0k')
    expect(r.baselines.a.liquidityUsd).toBe(20_000)
  })

  it('ignores small liquidity dips and keeps the peak', () => {
    const r = evaluateAlerts({
      tokens: [token('a')],
      prices: { a: { priceUsd: 1, change24hPct: 0, liquidityUsd: 70_000 } },
      baselines: { a: { priceUsd: 1, liquidityUsd: 100_000, at: 0 } },
      thresholdPct: 50,
    })
    expect(r.alerts).toEqual([])
    expect(r.baselines.a.liquidityUsd).toBe(100_000)
  })
})
