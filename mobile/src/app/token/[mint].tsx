import { Ionicons } from '@expo/vector-icons'
import * as Clipboard from 'expo-clipboard'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Alert, Button, Card, Skeleton, useThemeColor, type BottomSheetRef } from 'heroui-native'
import { useNotify } from '@/hooks/notify'
import { useRef } from 'react'
import { Linking, Pressable, Text, View } from 'react-native'
import { SafeAreaView } from '@/components/layout/safe-area-view'
import { PageHeader } from '@/components/layout/page-header'
import { Screen } from '@/components/layout/screen'
import { Attribution } from '@/components/ui/attribution'
import { IconButton } from '@/components/ui/icon-button'
import { TokenAvatar } from '@/components/ui/token-avatar'
import { MarketCard } from '@/features/token/components/market-card'
import { ReasonsList } from '@/features/token/components/reasons-list'
import { VerdictHero } from '@/features/token/components/verdict-hero'
import { Scanning } from '@/features/token/components/scanning'
import { ShareSheet } from '@/features/token/components/share-sheet'
import { toSaved, useScan } from '@/features/token/hooks'
import { useIsWatched, useToggleWatch } from '@/features/watchlist/hooks'
import { useSeekerWallet } from '@/components/providers/seeker-wallet-provider'
import { useTokenBalance } from '@/features/wallet/hooks'
import { short } from '@/lib/format'
import { WatchlistFullError } from '@/stores/watchlist'

export default function TokenScreen() {
  const { mint } = useLocalSearchParams<{ mint: string }>()
  const router = useRouter()
  const toast = useNotify()
  const { data, error, isLoading, refetch, isRefetching } = useScan(mint)
  const watching = useIsWatched(mint)
  const toggle = useToggleWatch()
  const shareRef = useRef<BottomSheetRef>(null)
  const owner = useSeekerWallet().account?.address
  const holds = (useTokenBalance(owner, mint).data?.amount ?? 0) > 0
  const [muted, accentForeground, danger] = useThemeColor(['muted', 'accent-foreground', 'danger'])

  const onWatch = () => {
    if (!data) return
    toggle.mutate(toSaved(data), {
      onSuccess: (added) =>
        toast.show({
          variant: added ? 'success' : 'default',
          label: added ? `Watching ${data.symbol}` : `Removed ${data.symbol}`,
          description: added ? 'Find it in your watchlist.' : undefined,
          ...(added
            ? {
                actionLabel: 'View',
                onActionPress: ({ hide }: { hide: () => void }) => {
                  hide()
                  router.navigate('/watchlist')
                },
              }
            : {}),
        }),
      onError: (e) =>
        toast.show({
          variant: 'warning',
          label: e instanceof WatchlistFullError ? 'Watchlist full' : 'Could not update watchlist',
          description: e.message,
        }),
    })
  }

  const header = (
    <PageHeader
      back="back"
      title={data?.symbol}
      subtitle={data ? 'Solana token' : undefined}
      right={
        data ? (
          <>
            <IconButton icon="share-social-outline" label="Share verdict" onPress={() => shareRef.current?.present()} />
            <IconButton
              icon={watching ? 'star' : 'star-outline'}
              tone={watching ? 'warning' : 'default'}
              label={watching ? 'Remove from watchlist' : 'Add to watchlist'}
              onPress={onWatch}
            />
          </>
        ) : null
      }
    />
  )

  if (isLoading) {
    return (
      <Screen header={header}>
        <Scanning />
        <Skeleton className="h-44 w-full rounded-3xl" />
        <Skeleton className="h-36 w-full rounded-3xl" />
      </Screen>
    )
  }

  if (error || !data) {
    return (
      <Screen header={header}>
        <Alert status="danger">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>Couldn’t check this token</Alert.Title>
            <Alert.Description>{(error as Error)?.message ?? 'Unknown error'}</Alert.Description>
          </Alert.Content>
        </Alert>
        <Button variant="secondary" onPress={() => refetch()}>
          <Button.Label>Try again</Button.Label>
        </Button>
      </Screen>
    )
  }

  const avoid = data.verdict === 'avoid'

  return (
    <Screen
      header={header}
      refreshing={isRefetching}
      onRefresh={refetch}
      footer={
        <SafeAreaView edges={['bottom']} className="border-t border-border bg-background px-5 pt-3">
          <View className="flex-row gap-2">
            {holds ? (
              <Button
                size="lg"
                variant={avoid ? 'danger' : 'secondary'}
                className="flex-1"
                onPress={() =>
                  router.push({ pathname: '/sell/[mint]', params: { mint: data.mint, symbol: data.symbol } })
                }
              >
                <Button.Label>Sell</Button.Label>
              </Button>
            ) : null}
            <Button
              size="lg"
              className="flex-1"
              variant={avoid ? 'danger-soft' : 'primary'}
              onPress={() =>
                router.push({
                  pathname: '/buy/[mint]',
                  params: { mint: data.mint, symbol: data.symbol, verdict: data.verdict },
                })
              }
            >
              <Ionicons name="flash" size={18} color={avoid ? danger : accentForeground} />
              <Button.Label>{avoid ? 'Buy anyway' : `Buy ${data.symbol}`}</Button.Label>
            </Button>
          </View>
          <Text className="py-2 text-center text-[11px] text-muted">
            Not financial advice. Signals are automated and can be wrong.
          </Text>
        </SafeAreaView>
      }
    >
      <View className="flex-row items-center gap-3">
        <TokenAvatar uri={data.imageUrl} symbol={data.symbol} size="lg" />
        <View className="flex-1">
          <Text className="font-display text-2xl text-foreground" numberOfLines={1}>
            {data.name}
          </Text>
          <Pressable
            className="flex-row items-center gap-1 self-start"
            accessibilityLabel="Copy token address"
            hitSlop={8}
            onPress={async () => {
              await Clipboard.setStringAsync(data.mint)
              toast.show({ label: 'Address copied', description: short(data.mint) })
            }}
          >
            <Text className="font-mono text-xs text-muted">{short(data.mint)}</Text>
            <Ionicons name="copy-outline" size={12} color={muted} />
          </Pressable>
        </View>
      </View>

      <VerdictHero data={data} />
      <ReasonsList reasons={data.reasons} />
      <MarketCard data={data} />

      {data.plan === 'demo' ? (
        <Alert status="default">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>Some holder signals need the CoinGecko Analyst plan and were skipped.</Alert.Description>
          </Alert.Content>
        </Alert>
      ) : null}

      <Card className="flex-row justify-around py-3">
        {data.socials.website ? <LinkButton icon="globe-outline" label="Website" url={data.socials.website} /> : null}
        {data.socials.twitter ? <LinkButton icon="logo-twitter" label="X" url={data.socials.twitter} /> : null}
        {data.socials.telegram ? (
          <LinkButton icon="paper-plane-outline" label="Telegram" url={data.socials.telegram} />
        ) : null}
        <LinkButton
          icon="analytics-outline"
          label="Chart"
          url={`https://www.geckoterminal.com/solana/tokens/${data.mint}`}
        />
      </Card>

      <Attribution />
      <ShareSheet data={data} sheetRef={shareRef} />
    </Screen>
  )
}

function LinkButton({ icon, label, url }: { icon: keyof typeof Ionicons.glyphMap; label: string; url: string }) {
  const muted = useThemeColor('muted')
  return (
    <Pressable
      onPress={() => Linking.openURL(url)}
      hitSlop={8}
      accessibilityRole="link"
      className="items-center gap-1 px-2"
    >
      <Ionicons name={icon} size={22} color={muted} />
      <Text className="text-[11px] text-muted">{label}</Text>
    </Pressable>
  )
}
