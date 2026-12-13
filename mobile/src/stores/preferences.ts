import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { mmkvStorage } from '@/lib/mmkv-storage'

export type Appearance = 'system' | 'light' | 'dark'

type PreferencesStore = {
  appearance: Appearance
  setAppearance: (appearance: Appearance) => void
  hasOnboarded: boolean
  setHasOnboarded: (value: boolean) => void
  /** Default SOL amount pre-filled in the buy sheet. */
  defaultBuySol: number
  setDefaultBuySol: (value: number) => void
  slippageBps: number
  setSlippageBps: (value: number) => void
  haptics: boolean
  setHaptics: (value: boolean) => void
  /** Offer to check a Solana address found on the clipboard when the app opens. */
  clipboardDetect: boolean
  setClipboardDetect: (value: boolean) => void
  lastClipboardOffer: string | null
  setLastClipboardOffer: (value: string | null) => void
  /** The home screen's "share a link to check it" tip has been dismissed. */
  shareTipDismissed: boolean
  setShareTipDismissed: (value: boolean) => void
}

export const usePreferencesStore = create<PreferencesStore>()(
  persist(
    (set) => ({
      appearance: 'system',
      setAppearance: (appearance) => set({ appearance }),
      hasOnboarded: false,
      setHasOnboarded: (hasOnboarded) => set({ hasOnboarded }),
      defaultBuySol: 0.05,
      setDefaultBuySol: (defaultBuySol) => set({ defaultBuySol }),
      slippageBps: 100,
      setSlippageBps: (slippageBps) => set({ slippageBps }),
      haptics: true,
      setHaptics: (haptics) => set({ haptics }),
      clipboardDetect: true,
      setClipboardDetect: (clipboardDetect) => set({ clipboardDetect }),
      lastClipboardOffer: null,
      setLastClipboardOffer: (lastClipboardOffer) => set({ lastClipboardOffer }),
      shareTipDismissed: false,
      setShareTipDismissed: (shareTipDismissed) => set({ shareTipDismissed }),
    }),
    {
      name: 'preferences',
      version: 1,
      storage: createJSONStorage(() => mmkvStorage),
      partialize: ({
        appearance,
        hasOnboarded,
        defaultBuySol,
        slippageBps,
        haptics,
        clipboardDetect,
        lastClipboardOffer,
        shareTipDismissed,
      }) => ({
        appearance,
        hasOnboarded,
        defaultBuySol,
        slippageBps,
        haptics,
        clipboardDetect,
        lastClipboardOffer,
        shareTipDismissed,
      }),
    },
  ),
)
