import { useEffect } from 'react'
import { useWatchlistStore } from '@/stores/watchlist'
import { refreshWidget } from './refresh'

/** Keeps the home-screen widget in step with the watchlist (adds, removes, new verdicts). */
export function WidgetBridge() {
  useEffect(() => {
    void refreshWidget()
    return useWatchlistStore.subscribe((s, prev) => {
      if (s.tokens !== prev.tokens) void refreshWidget()
    })
  }, [])
  return null
}
