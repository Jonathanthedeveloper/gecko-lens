// New-launch radar: the newest Solana pools from CoinGecko, each run through the full rug check.
import { client, type CgEnv, type ScanResult } from './coingecko'

const NETWORK = 'solana'
// Quote-side assets: a new pool's interesting token is the other side.
const QUOTES = new Set([
  'So11111111111111111111111111111111111111112',
  'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
])

export interface RadarItem {
  mint: string
  name: string
  symbol: string
  imageUrl: string | null
  poolName: string
  dex: string | null
  createdAt: string
  ageMinutes: number
  liquidityUsd: number | null
  volume24hUsd: number | null
  verdict: ScanResult['verdict']
  score: number
  topFlag: string | null
}

export interface Radar {
  items: RadarItem[]
  counts: { avoid: number; caution: number; ok: number }
  page: number
  /** False on the last page CoinGecko serves, or when a page comes back empty. */
  hasMore: boolean
  fetchedAt: string
}

/** CoinGecko serves at most 10 pages of new pools. */
export const RADAR_MAX_PAGE = 10

const num = (v: unknown): number | null => {
  const n = v == null || v === '' ? NaN : Number(v)
  return Number.isFinite(n) ? n : null
}

/** Runs `fn` over `items` with at most `limit` in flight. */
async function pool<T, R>(items: T[], limit: number, fn: (t: T) => Promise<R>): Promise<PromiseSettledResult<R>[]> {
  const out: PromiseSettledResult<R>[] = new Array(items.length)
  let i = 0
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (i < items.length) {
        const k = i++
        out[k] = await fn(items[k]).then(
          (value) => ({ status: 'fulfilled', value }) as const,
          (reason) => ({ status: 'rejected', reason }) as const,
        )
      }
    }),
  )
  return out
}

export async function newLaunchRadar(
  env: CgEnv,
  scan: (mint: string) => Promise<ScanResult>,
  page = 1,
): Promise<Radar> {
  const res: any = await client(env).onchain.networks.newPools.getNetwork(NETWORK, {
    include: 'base_token,quote_token,dex',
    page,
  })
  const included = new Map<string, any>((res.included ?? []).map((x: any) => [`${x.type}:${x.id}`, x]))

  const seen = new Set<string>()
  const pools: { mint: string; p: any; token: any; dex: string | null }[] = []
  for (const p of res.data ?? []) {
    const base = included.get(`token:${p.relationships?.base_token?.data?.id}`)?.attributes
    const quote = included.get(`token:${p.relationships?.quote_token?.data?.id}`)?.attributes
    const token = base && QUOTES.has(base.address) && quote ? quote : base
    if (!token || QUOTES.has(token.address) || seen.has(token.address)) continue
    seen.add(token.address)
    const dex = included.get(`dex:${p.relationships?.dex?.data?.id}`)?.attributes?.name ?? null
    pools.push({ mint: token.address, p, token, dex })
  }

  const scans = await pool(pools, 6, ({ mint }) => scan(mint))
  const items: RadarItem[] = []
  pools.forEach(({ mint, p, token, dex }, i) => {
    const s = scans[i]
    if (s.status !== 'fulfilled') return
    const a = p.attributes
    const flag = s.value.reasons.find((r) => r.level === 'red') ?? s.value.reasons.find((r) => r.level === 'amber')
    items.push({
      mint,
      name: s.value.name || token.name,
      symbol: s.value.symbol || token.symbol,
      imageUrl: s.value.imageUrl ?? token.image_url ?? null,
      poolName: a.name,
      dex,
      createdAt: a.pool_created_at,
      ageMinutes: Math.max(0, Math.round((Date.now() - Date.parse(a.pool_created_at)) / 60_000)),
      liquidityUsd: num(a.reserve_in_usd),
      volume24hUsd: num(a.volume_usd?.h24),
      verdict: s.value.verdict,
      score: s.value.score,
      topFlag: flag?.title ?? null,
    })
  })

  const counts = { avoid: 0, caution: 0, ok: 0 }
  for (const it of items) counts[it.verdict]++
  const hasMore = page < RADAR_MAX_PAGE && (res.data ?? []).length > 0
  return { items, counts, page, hasMore, fetchedAt: new Date().toISOString() }
}
