import { useQuery } from '@tanstack/react-query'
import { useRouter } from 'expo-router'
import { Text, Pressable, View } from 'react-native'
import { Attribution } from '@/components/ui/attribution'
import { Screen } from '@/components/layout/screen'
import { TokenAvatar } from '@/components/ui/token-avatar'
import { VerdictBadge } from '@/features/token/components/verdict-badge'
import { api } from '@/lib/api'
import { pct, usd } from '@/lib/format'
import { useSeekerStatus, useWatchlist, watchSlots } from '@/features/watchlist/storage'

export default function WatchlistScreen() {
  const router = useRouter()
  const { data: list = [] } = useWatchlist()
  const { data: seeker } = useSeekerStatus()
  const mints = list.map((t) => t.mint)
  const { data: prices } = useQuery({
    queryKey: ['prices', mints],
    queryFn: () => api.prices(mints),
    enabled: mints.length > 0,
    refetchInterval: 30_000,
  })
  const slots = watchSlots(seeker)

  return (
    <Screen>
      <View className="flex-row items-baseline justify-between pt-4">
        <Text className="text-3xl font-black text-foreground">Watchlist</Text>
        <Text className="text-sm text-muted">
          {list.length}/{slots === Infinity ? '∞' : slots}
        </Text>
      </View>

      {!list.length ? (
        <View className="items-center gap-2 py-16">
          <Text className="text-base text-foreground">Nothing watched yet.</Text>
          <Text className="text-center text-sm text-muted">Tap ☆ on any verdict to keep an eye on it. Prices refresh every 30 seconds.</Text>
        </View>
      ) : (
        list.map((t) => {
          const p = prices?.[t.mint]
          return (
            <Pressable
              key={t.mint}
              onPress={() => router.push(`/token/${t.mint}`)}
              className="flex-row items-center gap-3 rounded-2xl bg-surface px-3 py-3"
            >
              <TokenAvatar uri={t.imageUrl} symbol={t.symbol} size={40} />
              <View className="flex-1 gap-1">
                <Text className="font-semibold text-foreground">{t.symbol}</Text>
                <VerdictBadge verdict={t.verdict} size="sm" />
              </View>
              <View className="items-end">
                <Text className="font-semibold text-foreground">{usd(p?.priceUsd)}</Text>
                <Text className={`text-sm ${(p?.change24hPct ?? 0) >= 0 ? 'text-success' : 'text-danger'}`}>{pct(p?.change24hPct)}</Text>
              </View>
            </Pressable>
          )
        })
      )}
      {slots !== Infinity ? (
        <Text className="text-center text-xs text-muted">Seeker Genesis holders get unlimited slots, SKR holders get 25.</Text>
      ) : null}
      <Attribution />
    </Screen>
  )
}
