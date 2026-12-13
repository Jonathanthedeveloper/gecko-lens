import { describe, expect, it } from 'vitest'
import type { ScanResult } from './coingecko'
import { esc, sharePageHtml, topReasons } from './share'

const scan = (over: Partial<ScanResult> = {}) =>
  ({
    mint: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
    name: 'Bonk',
    symbol: 'BONK',
    verdict: 'avoid',
    liquidityUsd: 12_345,
    holderCount: 1200,
    fdvUsd: 2_500_000,
    attribution: { text: 'On-chain data provided by GeckoTerminal', url: 'https://x' },
    reasons: [
      { id: 'a', level: 'green', title: 'Mint revoked', detail: 'ok' },
      { id: 'b', level: 'red', title: 'Dev holds 40%', detail: 'big' },
      { id: 'c', level: 'amber', title: 'Young pool', detail: 'new' },
      { id: 'd', level: 'red', title: 'Honeypot', detail: 'cannot sell' },
    ],
    ...over,
  }) as ScanResult

describe('share page', () => {
  it('puts red flags first and caps at three reasons', () => {
    expect(topReasons(scan()).map((r) => r.id)).toEqual(['b', 'd', 'c'])
  })

  it('has link-preview tags and an open-in-app link', () => {
    const html = sharePageHtml(scan(), 'https://api.example', new Date('2026-12-13T10:00:00Z'))
    expect(html).toContain('<title>$BONK: AVOID · Gecko Lens</title>')
    expect(html).toContain('property="og:description" content="Dev holds 40% · Honeypot · Young pool"')
    expect(html).toContain('href="geckolens://token/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263"')
    expect(html).toContain('Checked 2026-12-13 10:00 UTC')
  })

  it('escapes token names and symbols that come from the chain', () => {
    const html = sharePageHtml(scan({ name: '<script>alert(1)</script>', symbol: '"><img src=x onerror=1>' }), 'https://a')
    expect(html).not.toContain('<script>alert(1)')
    expect(html).not.toContain('<img src=x')
    expect(esc(`<a href="x">'&`)).toBe('&lt;a href=&quot;x&quot;&gt;&#39;&amp;')
  })
})
