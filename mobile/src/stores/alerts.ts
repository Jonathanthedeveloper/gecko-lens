import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { Baseline } from '@/features/alerts/types'
import type { SavedToken } from '@/features/watchlist/types'
import { mmkvStorage } from '@/lib/mmkv-storage'

type AlertsStore = {
  enabled: boolean
  setEnabled: (enabled: boolean) => void
  /** Price move (either direction) since the last alert that triggers a new one. */
  thresholdPct: number
  setThresholdPct: (pct: number) => void
  /** Also watch the tokens held in the connected wallet (from the last Wallet Health read). */
  includeHoldings: boolean
  setIncludeHoldings: (value: boolean) => void
  /** Developer sells, big-holder dumps and holders leaving (needs a fresh scan, so it uses the re-check budget). */
  ownershipAlerts: boolean
  setOwnershipAlerts: (value: boolean) => void
  /** Largest holdings from the last Wallet Health read; the background task has no wallet connection of its own. */
  heldTokens: SavedToken[]
  setHeldTokens: (tokens: SavedToken[]) => void
  /** When each token's verdict / ownership was last re-checked, so the per-run budget rotates through all of them. */
  checkedAt: Record<string, number>
  setCheckedAt: (checkedAt: Record<string, number>) => void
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
      includeHoldings: true,
      setIncludeHoldings: (includeHoldings) => set({ includeHoldings }),
      ownershipAlerts: true,
      setOwnershipAlerts: (ownershipAlerts) => set({ ownershipAlerts }),
      heldTokens: [],
      setHeldTokens: (heldTokens) => set({ heldTokens }),
      checkedAt: {},
      setCheckedAt: (checkedAt) => set({ checkedAt }),
      baselines: {},
      setBaselines: (baselines) => set({ baselines }),
      lastRunAt: null,
      setLastRunAt: (lastRunAt) => set({ lastRunAt }),
    }),
    { name: 'alerts', version: 2, storage: createJSONStorage(() => mmkvStorage) },
  ),
)
