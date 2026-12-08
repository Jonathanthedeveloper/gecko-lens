import { api } from '@/lib/api'
import { useWatchlistStore } from '@/stores/watchlist'
import type { WidgetRow } from './watchlist-widget'

export const WIDGET_ROWS = 3

type Prices = Awaited<ReturnType<typeof api.prices>>

/** Top watched tokens with fresh prices. Prices are best-effort: offline still shows verdicts. */
export async function loadWidgetRows(): Promise<WidgetRow[]> {
  const tokens = useWatchlistStore.getState().tokens.slice(0, WIDGET_ROWS)
  if (tokens.length === 0) return []
  const prices: Prices = await api.prices(tokens.map((t) => t.mint)).catch(() => ({}))
  return tokens.map((t) => ({
    mint: t.mint,
    symbol: t.symbol,
    verdict: t.verdict,
    priceUsd: prices[t.mint]?.priceUsd ?? null,
    change24hPct: prices[t.mint]?.change24hPct ?? null,
  }))
}
