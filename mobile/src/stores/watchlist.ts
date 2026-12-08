import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { SavedToken } from '@/features/watchlist/types'
import { mmkvStorage } from '@/lib/mmkv-storage'

export class WatchlistFullError extends Error {
  constructor(public limit: number) {
    super(`Your watchlist is full (${limit}). Hold SKR or a Seeker Genesis Token for more slots.`)
  }
}

type WatchlistStore = {
  tokens: SavedToken[]
  /** Adds or removes a token. Throws WatchlistFullError when adding past `limit`. Returns true if now watched. */
  toggle: (token: SavedToken, limit: number) => boolean
  remove: (mint: string) => void
  /** Refreshes the stored verdict after a new scan of a watched token. */
  update: (token: SavedToken) => void
}

export const useWatchlistStore = create<WatchlistStore>()(
  persist(
    (set, get) => ({
      tokens: [],
      toggle: (token, limit) => {
        const { tokens } = get()
        if (tokens.some((t) => t.mint === token.mint)) {
          set({ tokens: tokens.filter((t) => t.mint !== token.mint) })
          return false
        }
        if (tokens.length >= limit) throw new WatchlistFullError(limit)
        set({ tokens: [token, ...tokens] })
        return true
      },
      remove: (mint) => set({ tokens: get().tokens.filter((t) => t.mint !== mint) }),
      update: (token) =>
        set({ tokens: get().tokens.map((t) => (t.mint === token.mint ? { ...t, ...token, savedAt: t.savedAt } : t)) }),
    }),
    { name: 'watchlist', version: 1, storage: createJSONStorage(() => mmkvStorage) },
  ),
)
