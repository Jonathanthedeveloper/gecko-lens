import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { Baseline } from '@/features/alerts/types'
import { mmkvStorage } from '@/lib/mmkv-storage'

type AlertsStore = {
  enabled: boolean
  setEnabled: (enabled: boolean) => void
  /** Price move (either direction) since the last alert that triggers a new one. */
  thresholdPct: number
  setThresholdPct: (pct: number) => void
  baselines: Record<string, Baseline>
  setBaselines: (baselines: Record<string, Baseline>) => void
  lastRunAt: number | null
  setLastRunAt: (at: number) => void
}

export const useAlertsStore = create<AlertsStore>()(
  persist(
    (set) => ({
      enabled: false,
      setEnabled: (enabled) => set({ enabled }),
      thresholdPct: 20,
      setThresholdPct: (thresholdPct) => set({ thresholdPct }),
      baselines: {},
      setBaselines: (baselines) => set({ baselines }),
      lastRunAt: null,
      setLastRunAt: (lastRunAt) => set({ lastRunAt }),
    }),
    { name: 'alerts', version: 1, storage: createJSONStorage(() => mmkvStorage) },
  ),
)
