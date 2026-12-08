import AsyncStorage from '@react-native-async-storage/async-storage'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { SeekerStatus } from '@/features/seeker/types'
import type { Verdict } from '@/features/token/types'

export interface SavedToken {
  mint: string
  name: string
  symbol: string
  imageUrl: string | null
  verdict: Verdict
  savedAt: number
}

async function read<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}
const write = (key: string, value: unknown) => AsyncStorage.setItem(key, JSON.stringify(value))

const WATCH = 'gl.watchlist.v1'
const RECENT = 'gl.recent.v1'
const SEEKER = 'gl.seeker.v1'

export const FREE_WATCH_SLOTS = 5

export function watchSlots(status: SeekerStatus | null | undefined): number {
  if (status?.perks.includes('watchlist-unlimited')) return Infinity
  if (status?.perks.includes('watchlist-25')) return 25
  return FREE_WATCH_SLOTS
}

export function useWatchlist() {
  return useQuery({ queryKey: [WATCH], queryFn: () => read<SavedToken[]>(WATCH, []) })
}

export function useToggleWatch() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ token, limit }: { token: SavedToken; limit: number }) => {
      const list = await read<SavedToken[]>(WATCH, [])
      const exists = list.some((t) => t.mint === token.mint)
      if (!exists && list.length >= limit) {
        throw new Error(`Your watchlist is full (${limit}). Hold SKR or a Seeker Genesis Token for more slots.`)
      }
      const next = exists ? list.filter((t) => t.mint !== token.mint) : [token, ...list]
      await write(WATCH, next)
      return next
    },
    onSuccess: (next) => qc.setQueryData([WATCH], next),
  })
}

export function useRecent() {
  return useQuery({ queryKey: [RECENT], queryFn: () => read<SavedToken[]>(RECENT, []) })
}

export async function pushRecent(token: SavedToken) {
  const list = await read<SavedToken[]>(RECENT, [])
  const next = [token, ...list.filter((t) => t.mint !== token.mint)].slice(0, 12)
  await write(RECENT, next)
  return next
}

export function useSeekerStatus() {
  return useQuery({ queryKey: [SEEKER], queryFn: () => read<SeekerStatus | null>(SEEKER, null) })
}

export function useSaveSeekerStatus() {
  const qc = useQueryClient()
  return async (status: SeekerStatus | null) => {
    await write(SEEKER, status)
    qc.setQueryData([SEEKER], status)
  }
}
