import { describe, expect, it } from 'vitest'
import { parseTokenAmount, sellAmount } from './amounts'

describe('sellAmount', () => {
  it('sells everything at 100% and rounds down otherwise', () => {
    expect(sellAmount('1001', 100)).toBe('1001')
    expect(sellAmount('1001', 50)).toBe('500')
    expect(sellAmount('3', 25)).toBe('0')
  })
})

describe('parseTokenAmount', () => {
  const max = '397586970553370' // 3,975,869,705.53370 with 5 decimals

  it('converts decimals exactly, without float rounding', () => {
    expect(parseTokenAmount('1.5', 5, max)).toBe('150000')
    expect(parseTokenAmount('0,00001', 5, max)).toBe('1')
    expect(parseTokenAmount('.25', 5, max)).toBe('25000')
    expect(parseTokenAmount('1000000', 5, max)).toBe('100000000000')
  })

  it('accepts the full balance and rejects more', () => {
    expect(parseTokenAmount('3975869705.5337', 5, max)).toBe(max)
    expect(parseTokenAmount('3975869705.53371', 5, max)).toBeNull()
  })

  it('rejects junk, zero and too many decimals', () => {
    for (const t of ['', '.', 'abc', '1.2.3', '-1', '0', '0.000', '1.000001']) {
      expect(parseTokenAmount(t, 5, max)).toBeNull()
    }
  })
})
