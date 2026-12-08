import { useSeekerStore } from '@/stores/seeker'
import type { SeekerStatus } from './types'

export const FREE_WATCH_SLOTS = 5

export function watchSlots(status: SeekerStatus | null | undefined): number {
  if (status?.perks.includes('watchlist-unlimited')) return Infinity
  if (status?.perks.includes('watchlist-25')) return 25
  return FREE_WATCH_SLOTS
}

export function useSeekerStatus() {
  return useSeekerStore((s) => s.status)
}

export function useWatchSlots() {
  return watchSlots(useSeekerStatus())
}

export function useHasPerk(perk: string) {
  return useSeekerStore((s) => !!s.status?.perks.includes(perk))
}
