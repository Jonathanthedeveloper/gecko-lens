import { describe, expect, it } from 'vitest'
import { heldTokensFrom } from './held'
import type { Holding } from './types'

const h = (mint: string, valueUsd: number | null, extra: Partial<Holding> = {}): Holding => ({
  mint,
  amount: 1,
  rawAmount: '1',
  decimals: 0,
  priceUsd: null,
  valueUsd,
  name: null,
  symbol: null,
  imageUrl: null,
  verdict: null,
  score: null,
  topFlag: null,
  ...extra,
})

describe('heldTokensFrom', () => {
  it('keeps positions worth $5+ largest first and drops dust and unpriced tokens', () => {
    const out = heldTokensFrom([h('a', 6), h('b', 900), h('c', 4.99), h('d', null)])
    expect(out.map((t) => t.mint)).toEqual(['b', 'a'])
  })

  it('uses the last known verdict and a symbol fallback', () => {
    const [t] = heldTokensFrom([h('Mint1111', 50, { verdict: 'avoid', symbol: '$RUG' }), h('x', 1)])
    expect(t).toMatchObject({ symbol: 'RUG', verdict: 'avoid' })
  })

  it('caps the list', () => {
    expect(heldTokensFrom(Array.from({ length: 40 }, (_, i) => h(`m${i}`, 100 + i)))).toHaveLength(15)
  })
})
