import { describe, expect, it } from 'vitest'
import { X_STATUS_URL, oembedHtmlToText } from './x'

describe('X post links', () => {
  it('matches x.com and twitter.com status URLs', () => {
    expect('https://x.com/someone/status/1866123456789?s=20'.match(X_STATUS_URL)?.[1]).toBe('1866123456789')
    expect('see https://mobile.twitter.com/a_b/statuses/42'.match(X_STATUS_URL)?.[1]).toBe('42')
    expect('https://x.com/someone'.match(X_STATUS_URL)).toBeNull()
  })

  it('extracts text and t.co links from oEmbed html', () => {
    const html =
      '<blockquote class="twitter-tweet"><p lang="en" dir="ltr">New gem &amp; CA:<br>DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263 <a href="https://t.co/AbC123">pump.fun/…</a></p>&mdash; caller (@caller) <a href="https://x.com/caller/status/1">Dec 1</a></blockquote>'
    const r = oembedHtmlToText(html)
    expect(r.text).toBe('New gem & CA:\nDezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263 pump.fun/…')
    expect(r.links).toEqual(['https://t.co/AbC123'])
  })
})
