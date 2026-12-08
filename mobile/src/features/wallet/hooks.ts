import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'

/** Every holding in a wallet with a verdict on the biggest ones. */
export function useWalletHealth(owner: string | undefined) {
  return useQuery({
    queryKey: ['wallet-health', owner],
    queryFn: () => api.walletHealth(owner!),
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
