// Wallet cleanup: token accounts that hold nothing but rent. Closing one returns its ~0.002 SOL to the owner.
// The proxy only lists what can be closed; the app builds the close instructions and the wallet signs them.
import { address, createSolanaRpc } from '@solana/kit'

export interface CleanupEnv {
  RPC_URL?: string
  /** Wallet that receives the service fee. Without it cleanup is free and no fee is shown. */
  CLEANUP_TREASURY?: string
  /** Fee as basis points of the SOL reclaimed (default 1000 = 10%, never above MAX_FEE_BPS). */
  CLEANUP_FEE_BPS?: string
}

export interface CleanableAccount {
  address: string
  mint: string
  /** Token program that owns the account (needed to build the close instruction). */
  programId: string
  /** Rent returned when the account is closed, in lamports (string: may exceed 2^53 only in theory, but stays exact). */
  lamports: string
}

export interface CleanupPlan {
  owner: string
  accounts: CleanableAccount[]
  reclaimLamports: string
  /** Where the fee goes and how much (basis points of the reclaimed SOL); null = free. */
  fee: { treasury: string; bps: number } | null
}

const TOKEN_PROGRAMS = ['TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb']
export const TOKEN_2022 = TOKEN_PROGRAMS[1]
export const MAX_FEE_BPS = 2000
export const DEFAULT_FEE_BPS = 1000
const MAX_ACCOUNTS = 500
/** Token-2022 extensions that never stop an empty account from being closed. */
const HARMLESS_EXTENSIONS = new Set(['immutableOwner', 'memoTransfer', 'cpiGuard', 'nonTransferableAccount', 'transferFeeAmount'])

type Parsed = {
  pubkey: unknown
  account: { lamports: unknown; owner: unknown; data: unknown }
}

/** Why an account can't be closed, or null when it can. Exported for tests. */
export function blockedReason(acc: Parsed, owner: string): string | null {
  const info = (acc.account.data as any)?.parsed?.info
  if (!info?.mint || !info.tokenAmount) return 'unparsed'
  if (info.tokenAmount.amount !== '0') return 'has balance'
  if (info.state !== 'initialized') return 'frozen' // a frozen account can't be closed
  if (info.closeAuthority && info.closeAuthority !== owner) return 'close authority is someone else'
  if (info.isNative) return 'wrapped SOL'
  for (const ext of (info.extensions ?? []) as { extension: string; state?: { withheldAmount?: number | string } }[]) {
    if (!HARMLESS_EXTENSIONS.has(ext.extension)) return `extension ${ext.extension}`
    // Fees collected from transfers must be harvested before the account can go.
    if (ext.extension === 'transferFeeAmount' && Number(ext.state?.withheldAmount ?? 0) > 0) return 'withheld fees'
  }
  return null
}

/** Empty, closeable accounts from jsonParsed `getTokenAccountsByOwner` results, biggest rent first. */
export function closeableAccounts(lists: readonly { value: readonly Parsed[] }[], owner: string): CleanableAccount[] {
  const out: CleanableAccount[] = []
  for (const res of lists) {
    for (const acc of res.value) {
      if (blockedReason(acc, owner)) continue
      const info = (acc.account.data as any).parsed.info
      out.push({
        address: String(acc.pubkey),
        mint: info.mint,
        programId: String(acc.account.owner),
        lamports: String(acc.account.lamports),
      })
    }
  }
  return out.sort((a, b) => Number(BigInt(b.lamports) - BigInt(a.lamports))).slice(0, MAX_ACCOUNTS)
}

export function feeConfig(env: CleanupEnv): CleanupPlan['fee'] {
  const treasury = env.CLEANUP_TREASURY?.trim()
  if (!treasury) return null
  const asked = Number(env.CLEANUP_FEE_BPS ?? DEFAULT_FEE_BPS)
  const bps = Number.isFinite(asked) ? Math.min(Math.max(Math.round(asked), 0), MAX_FEE_BPS) : DEFAULT_FEE_BPS
  return bps > 0 ? { treasury, bps } : null
}

export async function cleanupPlan(env: CleanupEnv, owner: string): Promise<CleanupPlan> {
  const rpc = createSolanaRpc(env.RPC_URL || 'https://api.mainnet-beta.solana.com')
  const who = address(owner)
  const lists = await Promise.all(
    TOKEN_PROGRAMS.map((p) => rpc.getTokenAccountsByOwner(who, { programId: address(p) }, { encoding: 'jsonParsed' }).send()),
  )
  const accounts = closeableAccounts(lists as any, owner)
  return {
    owner,
    accounts,
    reclaimLamports: accounts.reduce((sum, a) => sum + BigInt(a.lamports), 0n).toString(),
    fee: feeConfig(env),
  }
}
