import { useMutation } from '@tanstack/react-query'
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
