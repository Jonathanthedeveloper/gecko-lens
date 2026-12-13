import { describe, expect, it } from 'vitest'
import {
  exactAmount,
  exceeds,
  formatTokenAmount,
  parseTokenAmount,
  payableRaw,
  rawToUsd,
  sellAmount,
  toRawAmount,
} from './amounts'

describe('sellAmount', () => {
  it('sells everything at 100% and rounds down otherwise', () => {
    expect(sellAmount('1001', 100)).toBe('1001')
    expect(sellAmount('1001', 50)).toBe('500')
    expect(sellAmount('3', 25)).toBe('0')
  })
})

describe('toRawAmount', () => {
  it('converts a human amount to base units', () => {
    expect(toRawAmount(0.05, 9)).toBe('50000000')
    expect(toRawAmount(1, 6)).toBe('1000000')
    expect(toRawAmount(0.25, 9)).toBe('250000000')
  })
})

describe('formatTokenAmount', () => {
  it('formats raw amounts for a label', () => {
    expect(formatTokenAmount('50000000', 9)).toBe('0.05')
    expect(formatTokenAmount('1000000', 6)).toBe('1')
    expect(formatTokenAmount('1500000000', 9)).toBe('1.5')
    expect(formatTokenAmount('0', 9)).toBe('0')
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

describe('payableRaw', () => {
  it('keeps 0.01 SOL back for fees when paying with SOL', () => {
    expect(payableRaw('1000000000', true)).toBe('990000000')
    expect(payableRaw('10000000', true)).toBe('0')
    expect(payableRaw('5000000', true)).toBe('0')
  })

  it('lets every unit of another token be spent', () => {
    expect(payableRaw('12345678901234567890', false)).toBe('12345678901234567890')
  })
})

describe('exceeds', () => {
  it('compares raw amounts without float rounding', () => {
    expect(exceeds('9007199254740993', '9007199254740992')).toBe(true)
    expect(exceeds('100', '100')).toBe(false)
  })
})

describe('exactAmount', () => {
  it('prints the exact amount with no trailing zeros', () => {
    expect(exactAmount('50000000', 9)).toBe('0.05')
    expect(exactAmount('1500000000', 9)).toBe('1.5')
    expect(exactAmount('7', 6)).toBe('0.000007')
    expect(exactAmount('3000000', 6)).toBe('3')
  })
})

describe('rawToUsd', () => {
  it('values a raw amount, or returns null without a price', () => {
    expect(rawToUsd('500000000', 9, 200)).toBe(100)
    expect(rawToUsd('500000000', 9, null)).toBeNull()
  })
})
