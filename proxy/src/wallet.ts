// Wallet health: every SPL token a wallet holds, valued and run through the rug check.
import { getPrimarySkrDomain, getSkrDomains } from '@solana-mobile/skr-domain'
import { address, createSolanaRpc } from '@solana/kit'
import { prices, tokenMeta, type CgEnv, type ScanResult, type TokenMeta } from './coingecko'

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

type ParsedAccounts = { value: readonly { account: { data: unknown } }[] }

/** Non-zero balances per mint across jsonParsed token-account lists (a mint can have several accounts). */
export function sumBalances(
  lists: readonly ParsedAccounts[],
  { skip = [] as readonly string[] } = {},
): Map<string, { raw: bigint; decimals: number }> {
  const byMint = new Map<string, { raw: bigint; decimals: number }>()
  for (const res of lists) {
    for (const acc of res.value) {
      const info = (acc.account.data as any)?.parsed?.info
      const amt = info?.tokenAmount
      if (!info?.mint || !amt || amt.amount === '0' || skip.includes(info.mint)) continue
      const prev = byMint.get(info.mint)
      byMint.set(info.mint, { raw: (prev?.raw ?? 0n) + BigInt(amt.amount), decimals: amt.decimals })
    }
  }
  return byMint
}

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

  const byMint = sumBalances(accounts)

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

/** A balance the user can pay with, including native SOL (mint = wrapped SOL). */
export interface SpendableToken {
  mint: string
  symbol: string | null
  name: string | null
  imageUrl: string | null
  decimals: number
  rawAmount: string
  amount: number
  priceUsd: number | null
  valueUsd: number | null
}

const MAX_SPENDABLE = 50
const MAX_UNPRICED = 20

/**
 * Every token a wallet can pay with, plus SOL, valued and sorted for the buy picker.
 * No rug scans: this is cheap enough to call whenever the buy sheet opens.
 */
export async function spendableTokens(env: WalletEnv, owner: string): Promise<SpendableToken[]> {
  const rpc = rpcFor(env)
  const who = address(owner)
  const [lamports, ...accounts] = await Promise.all([
    rpc.getBalance(who).send(),
    ...TOKEN_PROGRAMS.map((p) =>
      rpc.getTokenAccountsByOwner(who, { programId: address(p) }, { encoding: 'jsonParsed' }).send(),
    ),
  ])

  // Wrapped SOL is left out: native SOL (added below) is what Jupiter spends, and listing both shows SOL twice.
  const byMint = sumBalances(accounts, { skip: [SOL_MINT] })

  const mints = [...byMint.keys()]
  const [priced, meta] = await Promise.all([
    prices(env, [SOL_MINT, ...mints]).catch(() => ({}) as Awaited<ReturnType<typeof prices>>),
    tokenMeta(env, mints).catch(() => ({}) as Record<string, TokenMeta>),
  ])

  const solAmount = Number(lamports.value) / 1e9
  const solPrice = priced[SOL_MINT]?.priceUsd ?? null
  const sol: SpendableToken = {
    mint: SOL_MINT,
    symbol: 'SOL',
    name: 'Solana',
    imageUrl: null,
    decimals: 9,
    rawAmount: String(lamports.value),
    amount: solAmount,
    priceUsd: solPrice,
    valueUsd: solPrice != null ? solAmount * solPrice : null,
  }

  const tokens: SpendableToken[] = mints.map((mint) => {
    const { raw, decimals } = byMint.get(mint)!
    const amount = Number(raw) / 10 ** decimals
    const priceUsd = priced[mint]?.priceUsd ?? null
    const info = meta[mint]
    return {
      mint,
      symbol: info?.symbol ?? null,
      name: info?.name ?? null,
      imageUrl: info?.imageUrl ?? null,
      decimals,
      rawAmount: raw.toString(),
      amount,
      priceUsd,
      valueUsd: priceUsd != null ? amount * priceUsd : null,
    }
  })

  // Real holdings first (biggest value), then a few unpriced ones so nothing is truly hidden.
  const pricedTokens = tokens.filter((t) => (t.valueUsd ?? 0) >= 0.01).sort((a, b) => (b.valueUsd ?? 0) - (a.valueUsd ?? 0))
  const unpriced = tokens.filter((t) => (t.valueUsd ?? 0) < 0.01).slice(0, MAX_UNPRICED)
  return [sol, ...pricedTokens, ...unpriced].slice(0, MAX_SPENDABLE)
}

/** The wallet's .skr name: its primary one, else the first it owns, else null. */
export async function skrName(env: WalletEnv, owner: string): Promise<string | null> {
  const rpc = rpcFor(env)
  const wallet = address(owner)
  return (await getPrimarySkrDomain(rpc, wallet)) ?? (await getSkrDomains(rpc, wallet))[0] ?? null
}
