// Builds the transactions for wallet cleanup. Pure (no React Native), so it can be unit tested.
import { AccountRole, address, type Instruction } from '@solana/kit'
import type { CleanableAccount, CleanupPlan } from './types'

/** Close instructions per transaction: ~40 bytes each, so 20 stays well inside the 1232-byte limit. */
export const CLOSE_BATCH = 20
/** The service fee can never exceed this share of the SOL reclaimed, whatever the server says. */
export const MAX_FEE_BPS = 2000
const SYSTEM_PROGRAM = '11111111111111111111111111111111'
/** SPL Token / Token-2022 `CloseAccount` instruction. */
const CLOSE_ACCOUNT = 9

/** `CloseAccount`: sends the (empty) account's rent to the owner, who also signs. */
export function closeInstruction(account: CleanableAccount, owner: string): Instruction {
  return {
    programAddress: address(account.programId),
    accounts: [
      { address: address(account.address), role: AccountRole.WRITABLE },
      { address: address(owner), role: AccountRole.WRITABLE },
      { address: address(owner), role: AccountRole.READONLY_SIGNER },
    ],
    data: new Uint8Array([CLOSE_ACCOUNT]),
  }
}

/** System program transfer of `lamports` from `from` (signer) to `to`. */
export function transferInstruction(from: string, to: string, lamports: bigint): Instruction {
  const data = new Uint8Array(12)
  const view = new DataView(data.buffer)
  view.setUint32(0, 2, true) // SystemInstruction::Transfer
  view.setBigUint64(4, lamports, true)
  return {
    programAddress: address(SYSTEM_PROGRAM),
    accounts: [
      { address: address(from), role: AccountRole.WRITABLE_SIGNER },
      { address: address(to), role: AccountRole.WRITABLE },
    ],
    data,
  }
}

export interface CleanupBatch {
  instructions: Instruction[]
  accounts: number
  /** Rent returned by this batch, before the fee. */
  reclaimLamports: bigint
  feeLamports: bigint
}

/** Fee in lamports for `reclaim`, with the cap applied and rounded down. */
export function feeFor(reclaim: bigint, bps: number): bigint {
  const safe = Math.min(Math.max(Math.floor(bps), 0), MAX_FEE_BPS)
  return (reclaim * BigInt(safe)) / 10_000n
}

/** A valid treasury address, or null (then cleanup is simply free). */
function validTreasury(treasury: string): string | null {
  try {
    return address(treasury)
  } catch {
    return null
  }
}

/** The plan split into signable batches. Each batch carries its own fee, so every transaction stands alone. */
export function cleanupBatches(plan: CleanupPlan, size = CLOSE_BATCH): CleanupBatch[] {
  const treasury = plan.fee ? validTreasury(plan.fee.treasury) : null
  const batches: CleanupBatch[] = []
  for (let i = 0; i < plan.accounts.length; i += size) {
    const slice = plan.accounts.slice(i, i + size)
    const reclaim = slice.reduce((sum, a) => sum + BigInt(a.lamports), 0n)
    const feeLamports = treasury && plan.fee ? feeFor(reclaim, plan.fee.bps) : 0n
    const instructions = slice.map((a) => closeInstruction(a, plan.owner))
    if (feeLamports > 0n && treasury) instructions.push(transferInstruction(plan.owner, treasury, feeLamports))
    batches.push({ instructions, accounts: slice.length, reclaimLamports: reclaim, feeLamports })
  }
  return batches
}

/** Totals for the summary screen: what comes back, what the fee is, what the user keeps. */
export function cleanupTotals(plan: CleanupPlan) {
  const batches = cleanupBatches(plan)
  const reclaim = batches.reduce((s, b) => s + b.reclaimLamports, 0n)
  const fee = batches.reduce((s, b) => s + b.feeLamports, 0n)
  return { accounts: plan.accounts.length, reclaim, fee, net: reclaim - fee, transactions: batches.length }
}

/** Lamports as a short SOL string: "0.0408". */
export function formatSol(lamports: bigint): string {
  const sol = Number(lamports) / 1e9
  if (sol === 0) return '0'
  return sol >= 1 ? sol.toFixed(3) : sol.toFixed(4).replace(/0+$/, '').replace(/\.$/, '')
}
