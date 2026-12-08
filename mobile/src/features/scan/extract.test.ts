import { describe, expect, it } from 'vitest'
import { extractCandidates, normaliseOcr } from './extract'

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263'
const PUMP = 'Fc79mX9jgGYjiwjW81t6kaiknFgQvdm1FCcS1fZnpump'

describe('extractCandidates', () => {
  it('finds a contract address in a Telegram shill', () => {
    const r = extractCandidates(`🚀 $BETONBLACK just launched!! 100x easy\nCA: ${PUMP}\nLP burned ✅`)
    expect(r.addresses).toEqual([PUMP])
    expect(r.cashtags).toEqual(['BETONBLACK'])
  })

  it('pulls addresses out of DEX and explorer links', () => {
    const r = extractCandidates(
      `https://pump.fun/coin/${PUMP} and https://dexscreener.com/solana/${BONK}?ref=x https://www.geckoterminal.com/solana/pools/5zpyutJu9ee6jFymDGoK7F6S5Kczqtc9FomP3ueKuyA9`,
    )
    expect(r.addresses).toEqual([PUMP, BONK, '5zpyutJu9ee6jFymDGoK7F6S5Kczqtc9FomP3ueKuyA9'])
  })

  it('ignores wrapped SOL, programs, quote cashtags and signatures', () => {
    const sig = '5'.repeat(30) + 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ123456789abcd'
    const r = extractCandidates(`swap So11111111111111111111111111111111111111112 for $SOL $USDC tx ${sig}`)
    expect(r.addresses).toEqual([])
    expect(r.cashtags).toEqual([])
  })

  it('dedupes and keeps order', () => {
    expect(extractCandidates(`${BONK} ${BONK} ${PUMP}`).addresses).toEqual([BONK, PUMP])
  })

  it('returns nothing for plain text', () => {
    expect(extractCandidates('gm frens, wagmi')).toEqual({ addresses: [], cashtags: [] })
  })
})

describe('normaliseOcr', () => {
  it('rejoins an address split across two OCR lines', () => {
    const text = normaliseOcr(['CA: Fc79mX9jgGYjiwjW81t6', 'kaiknFgQvdm1FCcS1fZnpump'])
    expect(extractCandidates(text).addresses).toEqual([PUMP])
  })

  it('removes spaces ML Kit inserts and fixes l→1 inside an address', () => {
    const text = normaliseOcr([
      'Alpha Calls',
      'CA:',
      'DezXAZ8z7 PnrnRJj z3wXBoRgixCa6xjnB7YaBlpPB263',
      'Not financial advice. DYOR.',
    ])
    expect(extractCandidates(text).addresses).toEqual([BONK])
    expect(text).toContain('Not financial advice. DYOR.')
  })
})
