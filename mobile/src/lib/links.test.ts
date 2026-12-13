import { describe, expect, it } from 'vitest'
import { shareLink, tokenRouteFromLink } from './links'

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263'

describe('tokenRouteFromLink', () => {
  it('maps shared verdict links to the token screen', () => {
    expect(tokenRouteFromLink(`https://gecko-lens-api.workers.dev/t/${BONK}`)).toBe(`/token/${BONK}`)
    expect(tokenRouteFromLink(`/t/${BONK}?utm=tg#x`)).toBe(`/token/${BONK}`)
  })

  it('leaves everything else alone', () => {
    expect(tokenRouteFromLink('/settings')).toBeNull()
    expect(tokenRouteFromLink('/t/not-an-address')).toBeNull()
    expect(tokenRouteFromLink(`/x/t/${BONK}`)).toBeNull()
  })
})

describe('shareLink', () => {
  it('joins without double slashes', () => {
    expect(shareLink('https://a.dev/', BONK)).toBe(`https://a.dev/t/${BONK}`)
  })
})
