import { describe, expect, it } from 'vitest'
import type { SavedToken } from '@/features/watchlist/types'
import { evaluateAlerts, pickRechecks } from './logic'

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

  describe('ownership signals', () => {
    const base = { priceUsd: 1, at: 0 }
    const run = (prev: object, risk: object) =>
      evaluateAlerts({
        tokens: [token('a')],
        prices: { a: { priceUsd: 1, change24hPct: 0 } },
        baselines: { a: { ...base, ...prev } },
        risks: { a: { devHoldingPct: null, largestHolderPct: null, holderCount: null, ...risk } },
        thresholdPct: 50,
        now: 7,
      })

    it('records ownership numbers on first sighting', () => {
      const r = evaluateAlerts({
        tokens: [token('a')],
        prices: { a: { priceUsd: 1, change24hPct: 0 } },
        baselines: {},
        risks: { a: { devHoldingPct: 8, largestHolderPct: 12, holderCount: 900 } },
        thresholdPct: 50,
        now: 1,
      })
      expect(r.alerts).toEqual([])
      expect(r.baselines.a).toMatchObject({ devHoldingPct: 8, largestHolderPct: 12, holderCount: 900 })
    })

    it('alerts when the developer sells half their stake, then resets', () => {
      const r = run({ devHoldingPct: 8 }, { devHoldingPct: 3 })
      expect(r.alerts.map((a) => a.kind)).toEqual(['developer'])
      expect(r.baselines.a.devHoldingPct).toBe(3)
      expect(run(r.baselines.a, { devHoldingPct: 3 }).alerts).toEqual([])
    })

    it('ignores small dev sells and tiny stakes', () => {
      expect(run({ devHoldingPct: 8 }, { devHoldingPct: 6 }).alerts).toEqual([])
      expect(run({ devHoldingPct: 0.8 }, { devHoldingPct: 0 }).alerts).toEqual([])
    })

    it('measures slow dev sells from the peak', () => {
      const r1 = run({ devHoldingPct: 8 }, { devHoldingPct: 6 })
      expect(r1.baselines.a.devHoldingPct).toBe(8)
      expect(run(r1.baselines.a, { devHoldingPct: 3.9 }).alerts.map((a) => a.kind)).toEqual(['developer'])
    })

    it('alerts when the largest holder drops 5+ points', () => {
      expect(run({ largestHolderPct: 14 }, { largestHolderPct: 8 }).alerts.map((a) => a.kind)).toEqual(['whale'])
      expect(run({ largestHolderPct: 14 }, { largestHolderPct: 11 }).alerts).toEqual([])
      expect(run({ largestHolderPct: 4 }, { largestHolderPct: 0 }).alerts).toEqual([])
    })

    it('alerts when 15%+ of holders leave a token with 50+ holders', () => {
      expect(run({ holderCount: 1000 }, { holderCount: 800 }).alerts.map((a) => a.kind)).toEqual(['holders'])
      expect(run({ holderCount: 1000 }, { holderCount: 900 }).alerts).toEqual([])
      expect(run({ holderCount: 40 }, { holderCount: 10 }).alerts).toEqual([])
    })

    it('does nothing for a token with no fresh scan', () => {
      const r = evaluateAlerts({
        tokens: [token('a')],
        prices: { a: { priceUsd: 1, change24hPct: 0 } },
        baselines: { a: { ...base, devHoldingPct: 8 } },
        thresholdPct: 50,
      })
      expect(r.alerts).toEqual([])
      expect(r.baselines.a.devHoldingPct).toBe(8)
    })
  })
})

describe('pickRechecks', () => {
  const t = (mint: string, verdict: SavedToken['verdict']) => ({ mint, verdict })
  it('rotates through everything instead of re-checking the same risky tokens', () => {
    const tokens = [t('risky', 'avoid'), t('fine', 'ok'), t('meh', 'caution')]
    expect(pickRechecks(tokens, { risky: 100, meh: 100 }, 1).map((x) => x.mint)).toEqual(['fine'])
  })

  it('puts the riskiest first when nothing has been checked yet', () => {
    const tokens = [t('fine', 'ok'), t('risky', 'avoid'), t('meh', 'caution')]
    expect(pickRechecks(tokens, {}, 2).map((x) => x.mint)).toEqual(['risky', 'meh'])
  })
})
