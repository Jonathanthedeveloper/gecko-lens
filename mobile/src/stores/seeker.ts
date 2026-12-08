import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { SeekerStatus } from '@/features/seeker/types'
import { mmkvStorage } from '@/lib/mmkv-storage'

type SeekerStore = {
  /** Last verified Seeker status (SIWS + proxy check). Cleared on disconnect. */
  status: SeekerStatus | null
  verifiedAt: number | null
  setStatus: (status: SeekerStatus | null) => void
}

export const useSeekerStore = create<SeekerStore>()(
  persist(
    (set) => ({
      status: null,
      verifiedAt: null,
      setStatus: (status) => set({ status, verifiedAt: status ? Date.now() : null }),
    }),
    { name: 'seeker', version: 1, storage: createJSONStorage(() => mmkvStorage) },
  ),
)
