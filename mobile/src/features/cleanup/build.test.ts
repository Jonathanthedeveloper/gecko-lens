import { describe, expect, it } from 'vitest'
import { cleanupBatches, cleanupTotals, closeInstruction, feeFor, formatSol, MAX_FEE_BPS, transferInstruction } from './build'
import type { CleanupPlan } from './types'

const OWNER = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263'
const TREASURY = 'Fc79mX9jgGYjiwjW81t6kaiknFgQvdm1FCcS1fZnpump'
const TOKEN = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'
const accountAddr = (i: number) => (i % 2 ? OWNER : TREASURY) // any valid base58 address is fine for structure tests

const plan = (n: number, fee: CleanupPlan['fee'] = null): CleanupPlan => ({
  owner: OWNER,
  accounts: Array.from({ length: n }, (_, i) => ({
    address: accountAddr(i),
    mint: 'M',
    programId: TOKEN,
    lamports: '2039280',
  })),
  reclaimLamports: String(n * 2039280),
  fee,
})

describe('closeInstruction', () => {
  it('is a Token CloseAccount sending the rent back to the signing owner', () => {
    const ix = closeInstruction(plan(1).accounts[0], OWNER)
    expect(ix.programAddress).toBe(TOKEN)
    expect([...(ix.data ?? [])]).toEqual([9])
    expect(ix.accounts).toHaveLength(3)
    expect(ix.accounts?.[1].address).toBe(OWNER)
    expect(ix.accounts?.[2].address).toBe(OWNER)
  })
})

describe('transferInstruction', () => {
  it('encodes SystemProgram.Transfer (2) with a little-endian u64', () => {
    const ix = transferInstruction(OWNER, TREASURY, 203_928n)
    const data = ix.data as Uint8Array
    expect([...data.slice(0, 4)]).toEqual([2, 0, 0, 0])
    expect(new DataView(data.buffer).getBigUint64(4, true)).toBe(203_928n)
  })
})

describe('cleanupBatches', () => {
  it('splits into batches of 20 and adds no fee when free', () => {
    const b = cleanupBatches(plan(45))
    expect(b.map((x) => x.accounts)).toEqual([20, 20, 5])
    expect(b.every((x) => x.feeLamports === 0n)).toBe(true)
    expect(b[0].instructions).toHaveLength(20)
  })

  it('adds one fee transfer per batch, 10% of that batch', () => {
    const b = cleanupBatches(plan(25, { treasury: TREASURY, bps: 1000 }))
    expect(b).toHaveLength(2)
    expect(b[0].instructions).toHaveLength(21)
    expect(b[0].feeLamports).toBe((20n * 2039280n) / 10n)
    expect(b[1].feeLamports).toBe((5n * 2039280n) / 10n)
  })

  it('ignores a fee whose treasury is not an address', () => {
    expect(cleanupBatches(plan(3, { treasury: 'not-an-address', bps: 1000 }))[0].feeLamports).toBe(0n)
  })
})

describe('feeFor', () => {
  it('rounds down and caps the share whatever the server asks for', () => {
    expect(feeFor(1_000_001n, 1000)).toBe(100_000n)
    expect(feeFor(1_000_000n, 9000)).toBe((1_000_000n * BigInt(MAX_FEE_BPS)) / 10_000n)
    expect(feeFor(1_000_000n, -5)).toBe(0n)
  })
})

describe('cleanupTotals and formatSol', () => {
  it('shows what the user keeps after the fee', () => {
    const t = cleanupTotals(plan(10, { treasury: TREASURY, bps: 1000 }))
    expect(t).toMatchObject({ accounts: 10, transactions: 1 })
    expect(t.reclaim).toBe(20_392_800n)
    expect(t.net).toBe(t.reclaim - t.fee)
    expect(formatSol(t.net)).toBe('0.0184')
  })

  it('formats SOL compactly', () => {
    expect(formatSol(0n)).toBe('0')
    expect(formatSol(2_039_280n)).toBe('0.002')
    expect(formatSol(1_500_000_000n)).toBe('1.500')
  })
})
