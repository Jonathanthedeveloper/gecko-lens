import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { SavedToken } from '@/features/watchlist/types'
import { mmkvStorage } from '@/lib/mmkv-storage'

const MAX_RECENTS = 12

type RecentsStore = {
  tokens: SavedToken[]
  push: (token: SavedToken) => void
  clear: () => void
}

export const useRecentsStore = create<RecentsStore>()(
  persist(
    (set, get) => ({
      tokens: [],
      push: (token) =>
        set({ tokens: [token, ...get().tokens.filter((t) => t.mint !== token.mint)].slice(0, MAX_RECENTS) }),
      clear: () => set({ tokens: [] }),
    }),
    { name: 'recents', version: 1, storage: createJSONStorage(() => mmkvStorage) },
  ),
)
