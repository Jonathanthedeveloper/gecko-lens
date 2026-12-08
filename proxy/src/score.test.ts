import { describe, expect, it } from 'vitest'
import { scoreSignals, type Signals } from './score'

const healthy: Signals = {
  mintAuthority: 'no',
  freezeAuthority: 'no',
  isHoneypot: false,
  top10Pct: 22,
  holderCount: 50_000,
  largestHolderPct: 2,
  devHoldingPct: 0,
  gtScore: 80,
  launchpadGraduated: null,
  liquidityUsd: 2_000_000,
  fdvUsd: 50_000_000,
  poolAgeHours: 24 * 90,
  h1Buys: 200,
  h1Sells: 210,
  h1BuyVolumeUsd: 40_000,
  h1SellVolumeUsd: 42_000,
  priceChangeH1Pct: -1,
  holderChange7dPct: 4,
}

describe('scoreSignals', () => {
  it('rates a healthy token OK with only green reasons', () => {
    const r = scoreSignals(healthy)
    expect(r.verdict).toBe('ok')
    expect(r.score).toBe(100)
    expect(r.reasons.every((x) => x.level === 'green')).toBe(true)
  })

  it('forces AVOID when mint authority is still enabled', () => {
    const r = scoreSignals({ ...healthy, mintAuthority: 'yes' })
    expect(r.verdict).toBe('avoid')
    expect(r.reasons[0].id).toBe('mint')
    expect(r.reasons[0].level).toBe('red')
  })

  it('forces AVOID for freeze authority and honeypots', () => {
    expect(scoreSignals({ ...healthy, freezeAuthority: 'yes' }).verdict).toBe('avoid')
    expect(scoreSignals({ ...healthy, isHoneypot: true }).verdict).toBe('avoid')
  })

  it('flags a typical fresh rug setup as AVOID', () => {
    const r = scoreSignals({
      ...healthy,
      top10Pct: 71,
      holderCount: 80,
      liquidityUsd: 8_000,
      poolAgeHours: 3,
      h1BuyVolumeUsd: 1_000,
      h1SellVolumeUsd: 3_000,
      priceChangeH1Pct: -40,
      gtScore: 20,
    })
    expect(r.verdict).toBe('avoid')
    const red = r.reasons.filter((x) => x.level === 'red').map((x) => x.id)
    expect(red).toEqual(expect.arrayContaining(['liquidity', 'age', 'holders', 'sells', 'gt']))
  })

  it('lands in CAUTION for a young but otherwise fine token', () => {
    const r = scoreSignals({ ...healthy, poolAgeHours: 72, liquidityUsd: 30_000, top10Pct: 50 })
    expect(r.verdict).toBe('caution')
  })

  it('never treats missing data as green', () => {
    const r = scoreSignals({
      ...healthy,
      mintAuthority: null,
      freezeAuthority: null,
      top10Pct: null,
      liquidityUsd: null,
      poolAgeHours: null,
    })
    const unknown = r.reasons.filter((x) => x.level === 'unknown').map((x) => x.id)
    expect(unknown).toEqual(expect.arrayContaining(['mint', 'freeze', 'holders', 'liquidity', 'age']))
    expect(r.reasons.find((x) => x.id === 'mint')?.level).not.toBe('green')
  })

  it('orders reasons red first, green last', () => {
    const r = scoreSignals({ ...healthy, liquidityUsd: 5_000 })
    expect(r.reasons[0].level).toBe('red')
    expect(r.reasons[r.reasons.length - 1].level).toBe('green')
  })
})
