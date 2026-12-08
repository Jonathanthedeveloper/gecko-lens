import { useMutation, useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { useSeekerStore } from '@/stores/seeker'
import { useWatchlistStore } from '@/stores/watchlist'
import { watchSlots } from '@/features/seeker/hooks'
import type { SavedToken } from './types'

export function useWatchlist() {
  return useWatchlistStore((s) => s.tokens)
}

export function useIsWatched(mint: string) {
  return useWatchlistStore((s) => s.tokens.some((t) => t.mint === mint))
}

/** Toggle with the Seeker-perk slot limit applied. Rejects with WatchlistFullError when full. */
export function useToggleWatch() {
  return useMutation({
    mutationFn: async (token: SavedToken) =>
      useWatchlistStore.getState().toggle(token, watchSlots(useSeekerStore.getState().status)),
  })
}

/** Live prices for watched tokens (CoinGecko onchain simple price), refreshed every 30s. */
export function useWatchPrices(mints: string[]) {
  return useQuery({
    queryKey: ['prices', mints],
    queryFn: () => api.prices(mints),
    enabled: mints.length > 0,
    refetchInterval: 30_000,
  })
}
