import { describe, expect, it } from 'vitest'
import { sumBalances } from './wallet'

const SOL = 'So11111111111111111111111111111111111111112'
const acc = (mint: string, amount: string, decimals = 6) => ({
  account: { data: { parsed: { info: { mint, tokenAmount: { amount, decimals } } } } },
})

describe('sumBalances', () => {
  it('adds up accounts of the same mint across programs and drops empty ones', () => {
    const out = sumBalances([{ value: [acc('A', '5'), acc('B', '0')] }, { value: [acc('A', '7')] }])
    expect([...out.keys()]).toEqual(['A'])
    expect(out.get('A')).toEqual({ raw: 12n, decimals: 6 })
  })

  it('keeps amounts past 2^53 exact', () => {
    const big = '12345678901234567890'
    expect(sumBalances([{ value: [acc('A', big)] }]).get('A')?.raw.toString()).toBe(big)
  })

  it('leaves out skipped mints such as wrapped SOL', () => {
    const out = sumBalances([{ value: [acc(SOL, '1000', 9), acc('A', '1')] }], { skip: [SOL] })
    expect(out.has(SOL)).toBe(false)
    expect(out.has('A')).toBe(true)
  })
})
