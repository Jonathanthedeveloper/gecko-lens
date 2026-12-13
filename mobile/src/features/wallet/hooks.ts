import { type QueryClient, useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { useAlertsStore } from '@/stores/alerts'
import { heldTokensFrom } from './held'

/** Until this time, wallet reads skip the proxy's shared 30s cache (set right after a trade). */
let freshUntil = 0
const wantFresh = () => Date.now() < freshUntil

/**
 * Call after a buy or sell lands: refetches balances now and again once the transaction has had time to
 * confirm, bypassing the proxy cache for a minute so "Max" and "All" never use a pre-trade balance.
 */
export function refreshBalancesAfterTrade(qc: QueryClient) {
  freshUntil = Date.now() + 60_000
  const run = () => {
    for (const key of ['spendable', 'balance', 'wallet-health', 'cleanup']) qc.invalidateQueries({ queryKey: [key] })
  }
  run()
  setTimeout(run, 5_000)
}

/** Every holding in a wallet with a verdict on the biggest ones. */
export function useWalletHealth(owner: string | undefined) {
  return useQuery({
    queryKey: ['wallet-health', owner],
    queryFn: async () => {
      const health = await api.walletHealth(owner!, wantFresh())
      useAlertsStore.getState().setHeldTokens(heldTokensFrom(health.holdings))
      return health
    },
    enabled: !!owner,
    staleTime: 30_000,
  })
}

/** The wallet's .skr name (Seeker ID), or null when it has none. */
export function useSkrName(owner: string | undefined) {
  return useQuery({
    queryKey: ['skr', owner],
    queryFn: () => api.skrName(owner!),
    enabled: !!owner,
    staleTime: 60 * 60_000,
    retry: false,
  })
}

export function useTokenBalance(owner: string | undefined, mint: string) {
  return useQuery({
    queryKey: ['balance', owner, mint],
    queryFn: () => api.tokenBalance(owner!, mint),
    enabled: !!owner,
    staleTime: 10_000,
  })
}

/** Everything the wallet can pay with (SOL first), for the buy sheet's asset picker. */
export function useSpendableTokens(owner: string | undefined) {
  return useQuery({
    queryKey: ['spendable', owner],
    queryFn: () => api.spendableTokens(owner!, wantFresh()),
    enabled: !!owner,
    staleTime: 30_000,
  })
}
