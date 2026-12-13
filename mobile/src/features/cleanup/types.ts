// Shape returned by GET /v1/wallet/:owner/cleanup (proxy/src/cleanup.ts). Keep in sync.
export interface CleanableAccount {
  address: string
  mint: string
  programId: string
  /** Rent returned when this account is closed, in lamports. */
  lamports: string
}

export interface CleanupPlan {
  owner: string
  accounts: CleanableAccount[]
  reclaimLamports: string
  fee: { treasury: string; bps: number } | null
}
