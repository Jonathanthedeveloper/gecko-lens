import { Ionicons } from '@expo/vector-icons'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import * as Haptics from 'expo-haptics'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Button, Card, Separator, Skeleton, useThemeColor } from 'heroui-native'
import { useEffect } from 'react'
import { Alert, Linking, Pressable, Share, Text, View } from 'react-native'
import { Attribution } from '@/components/ui/attribution'
import { ReasonRow } from '@/features/token/components/reason-row'
import { Screen } from '@/components/layout/screen'
import { Sparkline } from '@/components/ui/sparkline'
import { TokenAvatar } from '@/components/ui/token-avatar'
import { VERDICT_COPY, VerdictBadge } from '@/features/token/components/verdict-badge'
import { api } from '@/lib/api'
import { age, pct, short, usd } from '@/lib/format'
import { pushRecent, useSeekerStatus, useToggleWatch, useWatchlist, watchSlots } from '@/features/watchlist/storage'

export default function TokenScreen() {
  const { mint } = useLocalSearchParams<{ mint: string }>()
  const router = useRouter()
  const qc = useQueryClient()
  const foreground = useThemeColor('foreground')
  const { data, error, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['scan', mint],
    queryFn: () => api.scan(mint),
    staleTime: 30_000,
  })
  const { data: watchlist } = useWatchlist()
  const { data: seeker } = useSeekerStatus()
  const toggle = useToggleWatch()
  const watching = watchlist?.some((t) => t.mint === mint)

  useEffect(() => {
    if (!data) return
    Haptics.notificationAsync(
      data.verdict === 'avoid'
        ? Haptics.NotificationFeedbackType.Error
        : data.verdict === 'caution'
          ? Haptics.NotificationFeedbackType.Warning
          : Haptics.NotificationFeedbackType.Success,
    ).catch(() => {})
    pushRecent({ mint: data.mint, name: data.name, symbol: data.symbol, imageUrl: data.imageUrl, verdict: data.verdict, savedAt: Date.now() }).then(
      (next) => qc.setQueryData(['gl.recent.v1'], next),
    )
  }, [data, qc])

  const header = (
    <View className="flex-row items-center justify-between pt-2">
      <Pressable onPress={() => router.back()} hitSlop={12} accessibilityLabel="Back">
        <Ionicons name="chevron-back" size={26} color={foreground} />
      </Pressable>
      {data ? (
        <View className="flex-row gap-5">
          <Pressable
            hitSlop={12}
            accessibilityLabel="Share verdict"
            onPress={() =>
              Share.share({
                message: `${data.symbol}: ${VERDICT_COPY[data.verdict].label} (${data.score}/100) on Gecko Lens\n${data.reasons
                  .filter((r) => r.level === 'red' || r.level === 'amber')
                  .slice(0, 3)
                  .map((r) => `• ${r.title}`)
                  .join('\n')}\nOn-chain data: GeckoTerminal / CoinGecko API`,
              })
            }
          >
            <Ionicons name="share-outline" size={24} color={foreground} />
          </Pressable>
          <Pressable
            hitSlop={12}
            accessibilityLabel={watching ? 'Remove from watchlist' : 'Add to watchlist'}
            onPress={() =>
              toggle.mutate(
                {
                  token: { mint: data.mint, name: data.name, symbol: data.symbol, imageUrl: data.imageUrl, verdict: data.verdict, savedAt: Date.now() },
                  limit: watchSlots(seeker),
                },
                { onError: (e) => Alert.alert('Watchlist', (e as Error).message) },
              )
            }
          >
            <Ionicons name={watching ? 'star' : 'star-outline'} size={24} color={foreground} />
          </Pressable>
        </View>
      ) : null}
    </View>
  )

  if (isLoading) {
    return (
      <Screen>
        {header}
        <View className="gap-3">
          <Skeleton className="h-12 w-2/3 rounded-xl" />
          <Skeleton className="h-24 w-full rounded-3xl" />
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-48 w-full rounded-2xl" />
        </View>
        <Text className="text-center text-sm text-muted">Checking liquidity, holders, authorities and recent trades…</Text>
      </Screen>
    )
  }

  if (error || !data) {
    return (
      <Screen>
        {header}
        <Text className="text-lg font-semibold text-foreground">Couldn’t check this token</Text>
        <Text className="text-base text-muted">{(error as Error)?.message}</Text>
        <Button variant="secondary" onPress={() => refetch()}>
          <Button.Label>Try again</Button.Label>
        </Button>
      </Screen>
    )
  }

  const stats: [string, string][] = [
    ['Price', usd(data.priceUsd)],
    ['24h', pct(data.change24hPct)],
    ['Liquidity', usd(data.liquidityUsd)],
    ['FDV', usd(data.fdvUsd)],
    ['Holders', data.holderCount?.toLocaleString('en-US') ?? '—'],
    ['Age', age(data.poolAgeHours)],
  ]

  return (
    <Screen>
      {header}
      <View className="flex-row items-center gap-3">
        <TokenAvatar uri={data.imageUrl} symbol={data.symbol} size={52} />
        <View className="flex-1">
          <Text className="text-2xl font-bold text-foreground" numberOfLines={1}>
            {data.symbol}
          </Text>
          <Text className="text-sm text-muted" numberOfLines={1}>
            {data.name} · {short(data.mint)}
          </Text>
        </View>
      </View>

      <VerdictBadge verdict={data.verdict} score={data.score} />

      <Card>
        <Card.Body>
          {data.reasons.map((r, i) => (
            <View key={r.id}>
              {i ? <Separator /> : null}
              <ReasonRow reason={r} />
            </View>
          ))}
        </Card.Body>
      </Card>

      <Card>
        <Card.Body className="gap-3">
          <View className="flex-row items-baseline justify-between">
            <Text className="text-xl font-bold text-foreground">{usd(data.priceUsd)}</Text>
            <Text className={`font-semibold ${(data.change24hPct ?? 0) >= 0 ? 'text-success' : 'text-danger'}`}>
              {pct(data.change24hPct)} 24h
            </Text>
          </View>
          <Sparkline points={data.chart} up={data.change24hPct != null ? data.change24hPct >= 0 : undefined} />
          <View className="flex-row flex-wrap">
            {stats.map(([k, v]) => (
              <View key={k} className="w-1/3 py-2">
                <Text className="text-xs text-muted">{k}</Text>
                <Text className="text-base font-semibold text-foreground">{v}</Text>
              </View>
            ))}
          </View>
          {data.topPool ? (
            <Text className="text-xs text-muted">
              Top pool: {data.topPool.name} on {data.topPool.dex}
            </Text>
          ) : null}
        </Card.Body>
      </Card>

      <View className="flex-row gap-2">
        <Button
          className="flex-1"
          size="lg"
          variant={data.verdict === 'avoid' ? 'danger-soft' : 'primary'}
          onPress={() => router.push({ pathname: '/buy/[mint]', params: { mint: data.mint, symbol: data.symbol, verdict: data.verdict } })}
        >
          <Button.Label>{data.verdict === 'avoid' ? 'Buy anyway' : `Buy ${data.symbol}`}</Button.Label>
        </Button>
        <Button size="lg" variant="secondary" isDisabled={isRefetching} onPress={() => refetch()}>
          <Ionicons name="refresh" size={18} color={foreground} />
        </Button>
      </View>

      <View className="flex-row justify-center gap-6">
        {data.socials.website ? <LinkIcon icon="globe-outline" url={data.socials.website} /> : null}
        {data.socials.twitter ? <LinkIcon icon="logo-twitter" url={data.socials.twitter} /> : null}
        {data.socials.telegram ? <LinkIcon icon="paper-plane-outline" url={data.socials.telegram} /> : null}
        <LinkIcon icon="open-outline" url={`https://www.geckoterminal.com/solana/tokens/${data.mint}`} />
      </View>

      <Text className="text-center text-xs text-muted">
        Not financial advice. Signals are automated and can be wrong.{data.plan === 'demo' ? ' Some holder signals need the Analyst plan.' : ''}
      </Text>
      <Attribution />
    </Screen>
  )
}

function LinkIcon({ icon, url }: { icon: keyof typeof Ionicons.glyphMap; url: string }) {
  const muted = useThemeColor('muted')
  return (
    <Pressable onPress={() => Linking.openURL(url)} hitSlop={10} accessibilityRole="link">
      <Ionicons name={icon} size={22} color={muted} />
    </Pressable>
  )
}
