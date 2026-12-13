import { useQuery } from '@tanstack/react-query'
import * as Haptics from 'expo-haptics'
import { useEffect } from 'react'
import { api } from '@/lib/api'
import { API_URL } from '@/lib/config'
import { shareLink } from '@/lib/links'
import { usePreferencesStore } from '@/stores/preferences'
import { useRecentsStore } from '@/stores/recents'
import { useWatchlistStore } from '@/stores/watchlist'
import type { ScanResult } from './types'

export const scanKey = (mint: string) => ['scan', mint] as const

/** Fetches the verdict, records it in recents, refreshes the watchlist copy and buzzes once per new result. */
export function useScan(mint: string) {
  const query = useQuery({ queryKey: scanKey(mint), queryFn: () => api.scan(mint), staleTime: 30_000 })
  const data = query.data

  useEffect(() => {
    if (!data) return
    if (usePreferencesStore.getState().haptics) {
      Haptics.notificationAsync(
        data.verdict === 'avoid'
          ? Haptics.NotificationFeedbackType.Error
          : data.verdict === 'caution'
            ? Haptics.NotificationFeedbackType.Warning
            : Haptics.NotificationFeedbackType.Success,
      ).catch(() => {})
    }
    const saved = toSaved(data)
    useRecentsStore.getState().push(saved)
    useWatchlistStore.getState().update(saved)
  }, [data])

  return query
}

export function toSaved(d: ScanResult) {
  return {
    mint: d.mint,
    name: d.name,
    symbol: d.symbol,
    imageUrl: d.imageUrl,
    verdict: d.verdict,
    score: d.score,
    savedAt: Date.now(),
  }
}

export function shareText(d: ScanResult) {
  const flags = d.reasons
    .filter((r) => r.level === 'red' || r.level === 'amber')
    .slice(0, 3)
    .map((r) => `• ${r.title}`)
  return [
    `${d.symbol}: ${d.verdict === 'avoid' ? 'AVOID' : d.verdict === 'caution' ? 'CAUTION' : 'LOOKS OK'} (${d.score}/100) on Gecko Lens`,
    ...flags,
    shareLink(API_URL, d.mint),
    'On-chain data: GeckoTerminal / CoinGecko API',
  ].join('\n')
}
