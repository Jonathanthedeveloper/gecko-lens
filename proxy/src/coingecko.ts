// CoinGecko onchain API client. The key lives only here, in the Worker.
import Coingecko from '@coingecko/coingecko-typescript'
import { scoreSignals, type Signals } from './score'

export interface CgEnv {
  COINGECKO_API_KEY?: string
  COINGECKO_PLAN?: string
}

export { APIError as CgError } from '@coingecko/coingecko-typescript'

const NETWORK = 'solana'

export function isPro(env: CgEnv): boolean {
  return env.COINGECKO_PLAN === 'pro'
}

/** Official CoinGecko TypeScript SDK client. Analyst key → "pro", Demo key → "demo". */
export function client(env: CgEnv): Coingecko {
  const pro = isPro(env)
  return new Coingecko({
    environment: pro ? 'pro' : 'demo',
    proAPIKey: pro ? env.COINGECKO_API_KEY : null,
    demoAPIKey: pro ? null : env.COINGECKO_API_KEY,
    maxRetries: 1,
    timeout: 5_000,
  })
}

/** Analyst-only endpoints: skipped on the Demo plan and never fatal. */
async function optional<T>(env: CgEnv, call: () => Promise<T>): Promise<T | null> {
  if (!isPro(env)) return null
  try {
    return await call()
  } catch {
    return null
  }
}

const num = (v: unknown): number | null => {
  if (v == null || v === '') return null
  const n = typeof v === 'number' ? v : Number(v)
  return Number.isFinite(n) ? n : null
}

const POOL_LABEL = /pool|raydium|orca|meteora|pump|amm|burn|lp\b|vault|jupiter|lifinity|phoenix|openbook/i

export interface ScanResult {
  mint: string
  name: string
  symbol: string
  decimals: number | null
  imageUrl: string | null
  priceUsd: number | null
  change24hPct: number | null
  fdvUsd: number | null
  marketCapUsd: number | null
  liquidityUsd: number | null
  volume24hUsd: number | null
  holderCount: number | null
  poolAgeHours: number | null
  topPool: { address: string; name: string; dex: string } | null
  /** Raw ownership numbers the app's alerts compare between checks (null = not reported on this plan). */
  risk: { devHoldingPct: number | null; largestHolderPct: number | null; holderCount: number | null }
  verdict: ReturnType<typeof scoreSignals>['verdict']
  score: number
  reasons: ReturnType<typeof scoreSignals>['reasons']
  chart: [number, number][] // [unix seconds, close USD], hourly, last 24h
  socials: { website?: string; twitter?: string; telegram?: string }
  plan: 'analyst' | 'demo'
  fetchedAt: string
  attribution: { text: string; url: string }
}

export async function scanToken(env: CgEnv, mint: string): Promise<ScanResult> {
  const cg = client(env)
  const tokens = cg.onchain.networks.tokens
  // SDK response types are kept loose here: several documented fields (e.g. developer_holding_percentage) are newer than the types.
  const [info, token, holders, holdersChart] = (await Promise.all([
    tokens.info.get(mint, { network: NETWORK }),
    tokens.getAddress(mint, { network: NETWORK, include: 'top_pools' }),
    optional(env, () => tokens.topHolders.get(mint, { network: NETWORK, holders: '10' })),
    optional(env, () => tokens.holdersChart.get(mint, { network: NETWORK, days: '7' })),
  ])) as any[]

  const ia = info.data.attributes
  const ta = token.data.attributes
  const pools: any[] = (token.included ?? []).filter((x: any) => x.type === 'pool')
  const top = pools[0]
  const poolAddresses = new Set(pools.map((p) => p.attributes.address))

  // Is our token the base or the quote of the top pool? Buys/sells are reported for the base token.
  const isBase = top?.relationships?.base_token?.data?.id === `${NETWORK}_${mint}`

  const pool: string | undefined = top?.attributes?.address
  const [trades, ohlcv]: any[] = pool
    ? await Promise.all([
        cg.onchain.networks.pools.trades.get(pool, { network: NETWORK, token: mint }).catch(() => null),
        cg.onchain.networks.pools.ohlcv
          .getTimeframe('hour', { network: NETWORK, pool_address: pool, aggregate: '1', limit: 24, token: mint })
          .catch(() => null),
      ])
    : [null, null]

  // Sell pressure from the last hour of trades in the top pool (kind is relative to `token=mint`).
  let h1BuyVolumeUsd: number | null = null
  let h1SellVolumeUsd: number | null = null
  if (trades?.data?.length) {
    const since = Date.now() - 3600_000
    h1BuyVolumeUsd = 0
    h1SellVolumeUsd = 0
    for (const tr of trades.data) {
      const a = tr.attributes
      if (Date.parse(a.block_timestamp) < since) continue
      const v = num(a.volume_in_usd) ?? 0
      if (a.kind === 'buy') h1BuyVolumeUsd += v
      else if (a.kind === 'sell') h1SellVolumeUsd += v
    }
  }
  const tx = top?.attributes?.transactions?.h1
  const h1Buys = tx ? num(isBase ? tx.buys : tx.sells) : null
  const h1Sells = tx ? num(isBase ? tx.sells : tx.buys) : null

  const created = pools.map((p) => Date.parse(p.attributes.pool_created_at)).filter((n) => Number.isFinite(n))
  const poolAgeHours = created.length ? (Date.now() - Math.min(...created)) / 3600_000 : null

  let largestHolderPct: number | null = null
  if (holders?.data?.attributes?.holders) {
    const wallets = (holders.data.attributes.holders as any[]).filter((h) => !poolAddresses.has(h.address) && !POOL_LABEL.test(h.label ?? ''))
    largestHolderPct = wallets.length ? Math.max(...wallets.map((h) => num(h.percentage) ?? 0)) : null
  }

  let holderChange7dPct: number | null = null
  const list: [string, number][] | undefined = holdersChart?.data?.attributes?.token_holders_list
  if (list && list.length > 1) {
    const first = num(list[0][1])
    const last = num(list[list.length - 1][1])
    if (first && last != null) holderChange7dPct = ((last - first) / first) * 100
  }

  const honeypot = ia.is_honeypot
  const signals: Signals = {
    mintAuthority: ia.mint_authority ?? null,
    freezeAuthority: ia.freeze_authority ?? null,
    isHoneypot: honeypot === true || honeypot === 'yes' ? true : honeypot === false || honeypot === 'no' ? false : null,
    top10Pct: num(ia.holders?.distribution_percentage?.top_10),
    holderCount: num(ia.holders?.count),
    largestHolderPct,
    devHoldingPct: num(ia.developer_holding_percentage),
    gtScore: num(ia.gt_score),
    launchpadGraduated: ia.launchpad_details ? Boolean(ia.launchpad_details.completed) : null,
    liquidityUsd: num(ta.total_reserve_in_usd) ?? num(top?.attributes?.reserve_in_usd),
    fdvUsd: num(ta.fdv_usd),
    poolAgeHours,
    h1Buys,
    h1Sells,
    h1BuyVolumeUsd,
    h1SellVolumeUsd,
    priceChangeH1Pct: isBase ? num(top?.attributes?.price_change_percentage?.h1) : null,
    holderChange7dPct,
  }
  const scored = scoreSignals(signals)

  const chart: [number, number][] = ((ohlcv?.data?.attributes?.ohlcv_list ?? []) as any[])
    .map((c) => [Number(c[0]), Number(c[4])] as [number, number])
    .sort((a, b) => a[0] - b[0])

  return {
    mint,
    name: ta.name ?? ia.name,
    symbol: ta.symbol ?? ia.symbol,
    decimals: num(ta.decimals ?? ia.decimals),
    imageUrl: ia.image_url ?? ia.image?.small ?? null,
    priceUsd: num(ta.price_usd),
    change24hPct: isBase ? num(top?.attributes?.price_change_percentage?.h24) : null,
    fdvUsd: num(ta.fdv_usd),
    marketCapUsd: num(ta.market_cap_usd),
    liquidityUsd: signals.liquidityUsd,
    volume24hUsd: num(ta.volume_usd?.h24),
    holderCount: signals.holderCount,
    poolAgeHours,
    topPool: top
      ? { address: top.attributes.address, name: top.attributes.name, dex: top.relationships?.dex?.data?.id ?? '' }
      : null,
    risk: {
      devHoldingPct: signals.devHoldingPct,
      largestHolderPct: signals.largestHolderPct,
      holderCount: signals.holderCount,
    },
    ...scored,
    chart,
    socials: {
      website: ia.websites?.[0],
      twitter: ia.twitter_handle ? `https://x.com/${ia.twitter_handle}` : undefined,
      telegram: ia.telegram_handle ? `https://t.me/${ia.telegram_handle}` : undefined,
    },
    plan: isPro(env) ? 'analyst' : 'demo',
    fetchedAt: new Date().toISOString(),
    attribution: { text: 'On-chain data provided by GeckoTerminal · Powered by CoinGecko API', url: 'https://www.coingecko.com/en/api/' },
  }
}

export interface Candidate {
  mint: string
  name: string
  symbol: string
  imageUrl: string | null
  liquidityUsd: number | null
}

/** Turns addresses (token or pool) and/or a cashtag query into token candidates, best liquidity first. */
export async function resolveCandidates(env: CgEnv, addresses: string[], query?: string): Promise<Candidate[]> {
  const cg = client(env)
  const out = new Map<string, Candidate>()
  const unique = [...new Set(addresses)].slice(0, 30)

  if (unique.length) {
    const tokens: any = await cg.onchain.networks.tokens.multi.getAddresses(unique.join(','), { network: NETWORK }).catch(() => null)
    for (const t of tokens?.data ?? []) {
      const a = t.attributes
      out.set(a.address, { mint: a.address, name: a.name, symbol: a.symbol, imageUrl: a.image_url ?? null, liquidityUsd: num(a.total_reserve_in_usd) })
    }
    const rest = unique.filter((a) => !out.has(a))
    if (rest.length) {
      const pools: any = await cg.onchain.networks.pools.multi
        .getAddresses(rest.join(','), { network: NETWORK, include: 'base_token' })
        .catch(() => null)
      for (const tok of (pools?.included ?? []).filter((x: any) => x.type === 'token')) {
        const a = tok.attributes
        if (!out.has(a.address)) out.set(a.address, { mint: a.address, name: a.name, symbol: a.symbol, imageUrl: a.image_url ?? null, liquidityUsd: null })
      }
    }
  }

  if (query) {
    const res: any = await cg.onchain.search.pools
      .get({ query: query.replace(/^\$/, ''), network: NETWORK, include: 'base_token' })
      .catch(() => null)
    const tokens = new Map<string, any>((res?.included ?? []).filter((x: any) => x.type === 'token').map((x: any) => [x.id, x.attributes]))
    for (const p of res?.data ?? []) {
      const base = tokens.get(p.relationships?.base_token?.data?.id)
      if (!base || out.has(base.address)) continue
      out.set(base.address, { mint: base.address, name: base.name, symbol: base.symbol, imageUrl: base.image_url ?? null, liquidityUsd: num(p.attributes.reserve_in_usd) })
    }
  }

  return [...out.values()].sort((a, b) => (b.liquidityUsd ?? -1) - (a.liquidityUsd ?? -1)).slice(0, 10)
}

export interface TokenMeta {
  name: string
  symbol: string
  imageUrl: string | null
}

/** Names, symbols and logos for up to 60 mints in a couple of calls (no per-token fan-out). */
export async function tokenMeta(env: CgEnv, mints: string[]): Promise<Record<string, TokenMeta>> {
  const list = [...new Set(mints)].slice(0, 60)
  if (!list.length) return {}
  const cg = client(env)
  const chunks: string[][] = []
  for (let i = 0; i < list.length; i += 30) chunks.push(list.slice(i, i + 30))
  const results = await Promise.all(
    chunks.map((c) =>
      cg.onchain.networks.tokens.multi
        .getAddresses(c.join(','), { network: NETWORK })
        .catch(() => null as any),
    ),
  )
  const out: Record<string, TokenMeta> = {}
  for (const res of results as any[]) {
    for (const t of res?.data ?? []) {
      const a = t.attributes
      out[a.address] = { name: a.name, symbol: a.symbol, imageUrl: a.image_url ?? null }
    }
  }
  return out
}

export async function prices(env: CgEnv, mints: string[], { liquidity = false } = {}) {
  const list = [...new Set(mints)].slice(0, isPro(env) ? 100 : 30)
  if (!list.length) return {}
  const cg = client(env)
  const chunks: string[][] = []
  for (let i = 0; i < list.length; i += 30) chunks.push(list.slice(i, i + 30))
  const [res, ...multis]: any[] = await Promise.all([
    cg.onchain.simple.networks.tokenPrice.getAddresses(list.join(','), {
      network: NETWORK,
      include_24hr_price_change: true,
      include_market_cap: true,
    }),
    // Pool reserves (liquidity) per token, used to spot liquidity being pulled.
    ...(liquidity
      ? chunks.map((c) => cg.onchain.networks.tokens.multi.getAddresses(c.join(','), { network: NETWORK }).catch(() => null))
      : []),
  ])
  const reserves = new Map<string, number | null>()
  for (const m of multis) for (const t of m?.data ?? []) reserves.set(t.attributes.address, num(t.attributes.total_reserve_in_usd))
  const a = res.data?.attributes ?? {}
  const out: Record<string, { priceUsd: number | null; change24hPct: number | null; liquidityUsd?: number | null }> = {}
  for (const m of list) {
    out[m] = { priceUsd: num(a.token_prices?.[m]), change24hPct: num(a.h24_price_change_percentage?.[m]) }
    if (liquidity) out[m].liquidityUsd = reserves.get(m) ?? null
  }
  return out
}
