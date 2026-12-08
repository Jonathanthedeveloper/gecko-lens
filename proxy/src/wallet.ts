// Wallet health: every SPL token a wallet holds, valued and run through the rug check.
import { getPrimarySkrDomain, getSkrDomains } from '@solana-mobile/skr-domain'
import { address, createSolanaRpc } from '@solana/kit'
import { prices, type CgEnv, type ScanResult } from './coingecko'

export interface WalletEnv extends CgEnv {
  RPC_URL?: string
}

const TOKEN_PROGRAMS = ['TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb']
const SOL_MINT = 'So11111111111111111111111111111111111111112'
// Stablecoins and SOL wrappers are not what a rug check is for.
const SKIP = new Set([
  SOL_MINT,
  'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
])
const MAX_SCANS = 10

export interface Holding {
  mint: string
  amount: number
  rawAmount: string
  decimals: number
  priceUsd: number | null
  valueUsd: number | null
  name: string | null
  symbol: string | null
  imageUrl: string | null
  verdict: ScanResult['verdict'] | null
  score: number | null
  topFlag: string | null
}

export interface WalletHealth {
  owner: string
  sol: { amount: number; valueUsd: number | null }
  totalUsd: number
  atRiskUsd: number
  holdings: Holding[]
  /** Tokens with a balance but no market on CoinGecko: often dead or scam airdrops. */
  unpriced: number
  counts: { avoid: number; caution: number; ok: number; unchecked: number }
}

const rpcFor = (env: WalletEnv) => createSolanaRpc(env.RPC_URL || 'https://api.mainnet-beta.solana.com')

export async function walletHealth(
  env: WalletEnv,
  owner: string,
  scan: (mint: string) => Promise<ScanResult>,
): Promise<WalletHealth> {
  const rpc = rpcFor(env)
  const who = address(owner)
  const [lamports, ...accounts] = await Promise.all([
    rpc.getBalance(who).send(),
    ...TOKEN_PROGRAMS.map((p) =>
      rpc.getTokenAccountsByOwner(who, { programId: address(p) }, { encoding: 'jsonParsed' }).send(),
    ),
  ])

  const byMint = new Map<string, { raw: bigint; decimals: number }>()
  for (const res of accounts) {
    for (const acc of res.value) {
      const info = (acc.account.data as any)?.parsed?.info
      const amt = info?.tokenAmount
      if (!info?.mint || !amt || amt.amount === '0') continue
      const prev = byMint.get(info.mint)
      byMint.set(info.mint, { raw: (prev?.raw ?? 0n) + BigInt(amt.amount), decimals: amt.decimals })
    }
  }

  const mints = [...byMint.keys()].filter((m) => !SKIP.has(m))
  const priced = await prices(env, [SOL_MINT, ...mints]).catch(() => ({}) as Awaited<ReturnType<typeof prices>>)
  const solAmount = Number(lamports.value) / 1e9
  const solPrice = priced[SOL_MINT]?.priceUsd ?? null

  let holdings: Holding[] = mints.map((mint) => {
    const { raw, decimals } = byMint.get(mint)!
    const amount = Number(raw) / 10 ** decimals
    const priceUsd = priced[mint]?.priceUsd ?? null
    return {
      mint,
      amount,
      rawAmount: raw.toString(),
      decimals,
      priceUsd,
      valueUsd: priceUsd != null ? amount * priceUsd : null,
      name: null,
      symbol: null,
      imageUrl: null,
      verdict: null,
      score: null,
      topFlag: null,
    }
  })
  holdings.sort((a, b) => (b.valueUsd ?? -1) - (a.valueUsd ?? -1))

  // Full checks for the most valuable positions; the rest are listed unchecked.
  const toScan = holdings.filter((h) => h.valueUsd != null && h.valueUsd >= 0.5).slice(0, MAX_SCANS)
  const scans = await Promise.allSettled(toScan.map((h) => scan(h.mint)))
  scans.forEach((s, i) => {
    if (s.status !== 'fulfilled') return
    const h = toScan[i]
    const flag = s.value.reasons.find((r) => r.level === 'red') ?? s.value.reasons.find((r) => r.level === 'amber')
    Object.assign(h, {
      name: s.value.name,
      symbol: s.value.symbol,
      imageUrl: s.value.imageUrl,
      verdict: s.value.verdict,
      score: s.value.score,
      topFlag: flag?.title ?? null,
    })
  })

  const unpriced = holdings.filter((h) => h.priceUsd == null).length
  holdings = holdings.filter((h) => h.priceUsd != null)
  const counts = { avoid: 0, caution: 0, ok: 0, unchecked: 0 }
  for (const h of holdings) counts[h.verdict ?? 'unchecked']++
  const tokenUsd = holdings.reduce((s, h) => s + (h.valueUsd ?? 0), 0)
  const atRiskUsd = holdings.filter((h) => h.verdict === 'avoid').reduce((s, h) => s + (h.valueUsd ?? 0), 0)
  const solUsd = solPrice != null ? solAmount * solPrice : null

  return {
    owner,
    sol: { amount: solAmount, valueUsd: solUsd },
    totalUsd: tokenUsd + (solUsd ?? 0),
    atRiskUsd,
    holdings,
    unpriced,
    counts,
  }
}

/** Raw balance of one token in a wallet (smallest units), for selling. */
export async function tokenBalance(env: WalletEnv, owner: string, mint: string) {
  const res = await rpcFor(env)
    .getTokenAccountsByOwner(address(owner), { mint: address(mint) }, { encoding: 'jsonParsed' })
    .send()
  let raw = 0n
  let decimals = 0
  for (const acc of res.value) {
    const amt = (acc.account.data as any)?.parsed?.info?.tokenAmount
    if (!amt) continue
    raw += BigInt(amt.amount)
    decimals = amt.decimals
  }
  return { rawAmount: raw.toString(), decimals, amount: Number(raw) / 10 ** decimals }
}

/** The wallet's .skr name: its primary one, else the first it owns, else null. */
export async function skrName(env: WalletEnv, owner: string): Promise<string | null> {
  const rpc = rpcFor(env)
  const wallet = address(owner)
  return (await getPrimarySkrDomain(rpc, wallet)) ?? (await getSkrDomains(rpc, wallet))[0] ?? null
}
