// Gecko Lens API (Cloudflare Worker). Fixed routes only: no generic pass-through to CoinGecko.
import { CgError, prices, resolveCandidates, scanToken, type CgEnv } from './coingecko'
import { buildSwap, quote, type JupEnv } from './jupiter'
import { createNonce, seekerStatus, verifySignIn, type SeekerEnv } from './seeker'
import { html, PRIVACY_HTML, TERMS_HTML } from './legal'
import { newLaunchRadar, RADAR_MAX_PAGE } from './radar'
import { skrName, spendableTokens, tokenBalance, walletHealth } from './wallet'
import { X_STATUS_URL, xPostText } from './x'
import type { QuoteResponse } from '@jup-ag/api'
import { ASSET_LINKS, FAVICON_PNG } from './well-known'
import { sharePageHtml } from './share'
import { cleanupPlan, type CleanupEnv } from './cleanup'
import { countScan, type ScanCountDb } from './stats'

interface Env extends CgEnv, SeekerEnv, JupEnv, CleanupEnv {
  /** Optional D1 database for anonymous scan counters (see migrations/). Without it counting is skipped. */
  DB?: ScanCountDb
  RATE_LIMITER?: { limit(opts: { key: string }): Promise<{ success: boolean }> }
}

const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/

// Best-effort per-isolate cache so a viral token shared by many people costs one CoinGecko fan-out.
const cache = new Map<string, { at: number; until: number; value: unknown }>()
// Requests already running, so concurrent callers for the same key share one upstream fan-out.
const inflight = new Map<string, Promise<unknown>>()

/**
 * Returns the cached value for `key` if it is younger than `ttlMs` (or `maxAgeMs`, when a caller
 * needs fresher data than other users of the same key), else runs `fn` once for all waiting callers.
 */
async function cached<T>(key: string, ttlMs: number, fn: () => Promise<T>, maxAgeMs = ttlMs): Promise<T> {
  const hit = cache.get(key)
  const now = Date.now()
  if (hit && hit.until > now && now - hit.at <= maxAgeMs) return hit.value as T
  const running = inflight.get(key)
  if (running) return running as Promise<T>
  const p = fn()
    .then((value) => {
      // Never cache empty results: they are usually an upstream hiccup, not a real answer.
      if (!(Array.isArray(value) && value.length === 0)) {
        cache.set(key, { at: Date.now(), until: Date.now() + ttlMs, value })
        if (cache.size > 500) cache.delete(cache.keys().next().value!)
      }
      return value
    })
    .finally(() => inflight.delete(key))
  inflight.set(key, p)
  return p
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8' } })
const fail = (status: number, error: string) => json({ error }, status)

export default {
  async fetch(req: Request, env: Env, ctx?: { waitUntil(p: Promise<unknown>): void }): Promise<Response> {
    const url = new URL(req.url)
    const path = url.pathname

    if (path === '/.well-known/assetlinks.json') return json(ASSET_LINKS)
    if (path === '/favicon.png') return new Response(FAVICON_PNG, { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' } })
    if (path === '/health') return json({ ok: true, plan: env.COINGECKO_PLAN ?? 'demo' })
    if (path === '/privacy') return html(PRIVACY_HTML)
    if (path === '/terms') return html(TERMS_HTML)

    if (env.RATE_LIMITER) {
      const ip = req.headers.get('cf-connecting-ip') ?? 'anon'
      const { success } = await env.RATE_LIMITER.limit({ key: ip })
      if (!success) return fail(429, 'Too many requests, slow down a little.')
    }

    // Scans shared by radar and wallet health: a few minutes old is fine there.
    const scanCached = (mint: string, maxAgeMs = 300_000) =>
      cached(`scan:${mint}`, 300_000, () => scanToken(env, mint), maxAgeMs)

    try {
      // GET /v1/scan/:mint → verdict + stats + chart
      let m = path.match(/^\/v1\/scan\/([^/]+)$/)
      if (m && req.method === 'GET') {
        const mint = m[1]
        if (!BASE58.test(mint)) return fail(400, 'That is not a Solana address.')
        // Background alert re-checks pass ?bg=1 so they don't inflate the counters.
        if (!url.searchParams.has('bg')) countScan(env.DB, mint, ctx)
        return json(await scanCached(mint, 30_000))
      }

      // GET /t/:mint → public verdict page for shared links (link preview + "open in app")
      m = path.match(/^\/t\/([^/]+)$/)
      if (m && req.method === 'GET') {
        const mint = m[1]
        if (!BASE58.test(mint)) return html('<p>That is not a Solana address.</p>', 400)
        countScan(env.DB, mint, ctx)
        const scan = await scanCached(mint, 120_000)
        return html(sharePageHtml(scan, url.origin), 200, 'public, max-age=60')
      }

      // POST /v1/resolve { addresses?: string[], query?: string } → token candidates
      if (path === '/v1/resolve' && req.method === 'POST') {
        const body = (await req.json()) as { addresses?: string[]; query?: string }
        const addresses = (body.addresses ?? []).filter((a) => BASE58.test(a))
        const query = body.query?.trim().slice(0, 40) || undefined
        if (!addresses.length && !query) return fail(400, 'Nothing to look up.')
        const key = `resolve:${addresses.sort().join(',')}:${query ?? ''}`
        return json({ candidates: await cached(key, 60_000, () => resolveCandidates(env, addresses, query)) })
      }

      // GET /v1/x?url=<x.com status link> → { text, author } (public oEmbed; t.co links expanded)
      if (path === '/v1/x' && req.method === 'GET') {
        const link = url.searchParams.get('url') ?? ''
        if (!X_STATUS_URL.test(link)) return fail(400, 'Not an X post link.')
        const post = await cached(`x:${link.match(X_STATUS_URL)![1]}`, 3_600_000, () => xPostText(link))
        if (!post) return fail(404, 'Couldn’t read that post. It may be private or deleted.')
        return json(post)
      }

      // GET /v1/prices?mints=a,b,c → { [mint]: { priceUsd, change24hPct } }
      if (path === '/v1/prices' && req.method === 'GET') {
        const mints = (url.searchParams.get('mints') ?? '').split(',').filter((a) => BASE58.test(a))
        const liquidity = url.searchParams.get('liquidity') === '1'
        const key = `prices:${liquidity ? 'l:' : ''}${[...mints].sort().join(',')}`
        return json({ prices: await cached(key, 15_000, () => prices(env, mints, { liquidity })) })
      }

      // GET /v1/radar?page=N → newest Solana pools, each with a verdict (20 pools a page, up to 10 pages)
      if (path === '/v1/radar' && req.method === 'GET') {
        const page = Math.min(RADAR_MAX_PAGE, Math.max(1, Number(url.searchParams.get('page')) || 1))
        return json(await cached(`radar:${page}`, 120_000, () => newLaunchRadar(env, scanCached, page)))
      }

      // GET /v1/wallet/:owner/health → holdings, value, verdicts
      m = path.match(/^\/v1\/wallet\/([^/]+)\/health$/)
      if (m && req.method === 'GET') {
        if (!BASE58.test(m[1])) return fail(400, 'Bad address')
        const owner = m[1]
        // ?fresh=1 right after a trade, so the app doesn't show the balance from before it
        const maxAge = url.searchParams.get('fresh') ? 0 : 30_000
        return json(await cached(`health:${owner}`, 30_000, () => walletHealth(env, owner, scanCached), maxAge))
      }

      // GET /v1/wallet/:owner/balance/:mint → raw token balance, for selling
      m = path.match(/^\/v1\/wallet\/([^/]+)\/balance\/([^/]+)$/)
      if (m && req.method === 'GET') {
        if (!BASE58.test(m[1]) || !BASE58.test(m[2])) return fail(400, 'Bad address')
        return json(await tokenBalance(env, m[1], m[2]))
      }

      // GET /v1/wallet/:owner/tokens → tokens the wallet can pay with (incl. SOL), for buying with any token
      m = path.match(/^\/v1\/wallet\/([^/]+)\/tokens$/)
      if (m && req.method === 'GET') {
        if (!BASE58.test(m[1])) return fail(400, 'Bad address')
        const owner = m[1]
        const maxAge = url.searchParams.get('fresh') ? 0 : 30_000
        return json({ tokens: await cached(`spend:${owner}`, 30_000, () => spendableTokens(env, owner), maxAge) })
      }

      // GET /v1/wallet/:owner/cleanup → empty token accounts that can be closed to get their rent back
      m = path.match(/^\/v1\/wallet\/([^/]+)\/cleanup$/)
      if (m && req.method === 'GET') {
        if (!BASE58.test(m[1])) return fail(400, 'Bad address')
        const owner = m[1]
        const maxAge = url.searchParams.get('fresh') ? 0 : 30_000
        return json(await cached(`cleanup:${owner}`, 30_000, () => cleanupPlan(env, owner), maxAge))
      }

      // GET /v1/skr/:owner → { domain } (null when the wallet has no .skr name)
      m = path.match(/^\/v1\/skr\/([^/]+)$/)
      if (m && req.method === 'GET') {
        if (!BASE58.test(m[1])) return fail(400, 'Bad address')
        const owner = m[1]
        return json({ domain: await cached(`skr:${owner}`, 3600_000, () => skrName(env, owner)) })
      }

      // GET /v1/swap/quote?inputMint&outputMint&amount[&slippageBps] → Jupiter quote (no wallet needed)
      if (path === '/v1/swap/quote' && req.method === 'GET') {
        const p = url.searchParams
        for (const k of ['inputMint', 'outputMint']) if (!BASE58.test(p.get(k) ?? '')) return fail(400, `Bad ${k}`)
        const amount = (p.get('amount') ?? '').replace(/^0+(?=\d)/, '')
        if (!/^[1-9]\d{0,29}$/.test(amount)) return fail(400, 'Bad amount')
        const slippage = Number(p.get('slippageBps') ?? 100)
        return json(
          await jupiterCall(() =>
            quote(env, {
              inputMint: p.get('inputMint')!,
              outputMint: p.get('outputMint')!,
              amount,
              slippageBps: Number.isFinite(slippage) ? Math.min(Math.max(slippage, 10), 1000) : 100,
            }),
          ),
        )
      }

      // POST /v1/swap/build { userPublicKey, quoteResponse } → unsigned base64 transaction for the wallet to sign and send
      if (path === '/v1/swap/build' && req.method === 'POST') {
        const body = (await req.json()) as { userPublicKey?: string; quoteResponse?: QuoteResponse }
        if (!BASE58.test(body.userPublicKey ?? '') || !body.quoteResponse) return fail(400, 'Missing wallet or quote')
        return json(await jupiterCall(() => buildSwap(env, body.userPublicKey!, body.quoteResponse!)))
      }

      // GET /v1/auth/nonce → fields for the Sign in with Solana payload
      if (path === '/v1/auth/nonce' && req.method === 'GET') return json(await createNonce(env))

      // POST /v1/seeker/verify { address, signedMessage, signature } (base64) → SGT + SKR status
      if (path === '/v1/seeker/verify' && req.method === 'POST') {
        const body = (await req.json()) as { address: string; signedMessage: string; signature: string }
        if (!BASE58.test(body.address ?? '')) return fail(400, 'Bad address')
        const owner = await verifySignIn(env, body).catch((e: Error) => {
          throw new HttpError(401, e.message)
        })
        return json(await seekerStatus(env, owner))
      }

      return fail(404, 'Not found')
    } catch (e) {
      if (e instanceof HttpError) return fail(e.status, e.message)
      if (e instanceof CgError) {
        if (e.status === 404) return fail(404, 'CoinGecko has no Solana token at that address.')
        if (e.status === 429) return fail(503, 'Data provider is busy, try again in a few seconds.')
        console.error('coingecko', e.status, e.message.slice(0, 300))
        return fail(502, 'Could not reach CoinGecko.')
      }
      console.error(e)
      return fail(500, 'Something went wrong.')
    }
  },
}

class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

/** Jupiter SDK errors carry the HTTP response; surface its message to the app. */
async function jupiterCall<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn()
  } catch (e: any) {
    const res: Response | undefined = e?.response
    let message = 'No route found for this token right now.'
    if (res) {
      const body = (await res.json().catch(() => null)) as { error?: string; errorCode?: string } | null
      if (body?.error) message = body.error
    }
    throw new HttpError(res?.status === 429 ? 503 : 422, message)
  }
}
