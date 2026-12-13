import { describe, expect, it } from 'vitest'
import { blockedReason, closeableAccounts, DEFAULT_FEE_BPS, feeConfig, MAX_FEE_BPS } from './cleanup'

const OWNER = 'Owner1111111111111111111111111111111111111'
const acc = (info: object, over: { lamports?: number; owner?: string; pubkey?: string } = {}) => ({
  pubkey: over.pubkey ?? 'Acct',
  account: {
    lamports: over.lamports ?? 2_039_280,
    owner: over.owner ?? 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',
    data: { parsed: { info: { mint: 'M', state: 'initialized', tokenAmount: { amount: '0', decimals: 6 }, ...info } } },
  },
})

describe('blockedReason', () => {
  it('lets an empty initialized account through', () => {
    expect(blockedReason(acc({}), OWNER)).toBeNull()
  })

  it('blocks balances, frozen accounts, foreign close authorities and wrapped SOL', () => {
    expect(blockedReason(acc({ tokenAmount: { amount: '5', decimals: 6 } }), OWNER)).toBe('has balance')
    expect(blockedReason(acc({ state: 'frozen' }), OWNER)).toBe('frozen')
    expect(blockedReason(acc({ closeAuthority: 'Other' }), OWNER)).toMatch(/close authority/)
    expect(blockedReason(acc({ closeAuthority: OWNER }), OWNER)).toBeNull()
    expect(blockedReason(acc({ isNative: true }), OWNER)).toBe('wrapped SOL')
  })

  it('handles Token-2022 extensions: harmless ones pass, unknown ones and withheld fees block', () => {
    expect(blockedReason(acc({ extensions: [{ extension: 'immutableOwner' }] }), OWNER)).toBeNull()
    expect(
      blockedReason(acc({ extensions: [{ extension: 'transferFeeAmount', state: { withheldAmount: 0 } }] }), OWNER),
    ).toBeNull()
    expect(
      blockedReason(acc({ extensions: [{ extension: 'transferFeeAmount', state: { withheldAmount: 12 } }] }), OWNER),
    ).toBe('withheld fees')
    expect(blockedReason(acc({ extensions: [{ extension: 'somethingNew' }] }), OWNER)).toMatch(/extension/)
  })
})

describe('closeableAccounts', () => {
  it('keeps only closeable accounts across programs, with their exact rent, biggest first', () => {
    const out = closeableAccounts(
      [
        { value: [acc({}, { pubkey: 'A', lamports: 2_039_280 }), acc({ tokenAmount: { amount: '1', decimals: 0 } }, { pubkey: 'B' })] },
        { value: [acc({}, { pubkey: 'C', lamports: 2_500_000, owner: 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb' })] },
      ],
      OWNER,
    )
    expect(out.map((a) => a.address)).toEqual(['C', 'A'])
    expect(out[0]).toMatchObject({ lamports: '2500000', programId: 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb' })
  })
})

describe('feeConfig', () => {
  it('is free without a treasury', () => {
    expect(feeConfig({})).toBeNull()
  })

  it('defaults to 10% and never goes above the cap', () => {
    expect(feeConfig({ CLEANUP_TREASURY: 'T' })).toEqual({ treasury: 'T', bps: DEFAULT_FEE_BPS })
    expect(feeConfig({ CLEANUP_TREASURY: 'T', CLEANUP_FEE_BPS: '9000' })?.bps).toBe(MAX_FEE_BPS)
    expect(feeConfig({ CLEANUP_TREASURY: 'T', CLEANUP_FEE_BPS: '0' })).toBeNull()
  })
})
