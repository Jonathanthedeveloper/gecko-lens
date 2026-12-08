import { Ionicons } from '@expo/vector-icons'
import { useQueryClient } from '@tanstack/react-query'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Alert, Button, Card, Separator, Skeleton, Spinner, TagGroup, useThemeColor } from 'heroui-native'
import { useEffect, useState } from 'react'
import { Linking, Text, View } from 'react-native'
import { PageHeader } from '@/components/layout/page-header'
import { SafeAreaView } from '@/components/layout/safe-area-view'
import { Screen } from '@/components/layout/screen'
import { useSeekerWallet } from '@/components/providers/seeker-wallet-provider'
import { EmptyState } from '@/components/ui/empty-state'
import { sellAmount, useBuy, useSellQuote } from '@/features/purchase/hooks'
import { useTokenBalance } from '@/features/wallet/hooks'

const PERCENTS = [25, 50, 100]

function tokens(n: number) {
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`
  if (n >= 1e3) return `${(n / 1e3).toFixed(2)}k`
  return n >= 1 ? n.toFixed(2) : n.toPrecision(3)
}

export default function SellScreen() {
  const { mint, symbol: symbolParam } = useLocalSearchParams<{ mint: string; symbol?: string }>()
  const symbol = symbolParam ?? 'token'
  const router = useRouter()
  const qc = useQueryClient()
  const owner = useSeekerWallet().account?.address
  const accentForeground = useThemeColor('accent-foreground')
  const [pct, setPct] = useState(100)
  const balance = useTokenBalance(owner, mint)
  const raw = balance.data ? sellAmount(balance.data.rawAmount, pct) : null
  const quote = useSellQuote(mint, raw)
  const { phase, buy: sell, busy, connected } = useBuy(quote.refetch)
  useEffect(() => {
    if (phase.kind === 'done') qc.invalidateQueries({ queryKey: ['wallet-health'] })
  }, [phase.kind, qc])
  const header = <PageHeader back="close" title={`Sell ${symbol}`} subtitle="Get SOL back · best price via Jupiter" />

  if (phase.kind === 'done') {
    return (
      <Screen edges={['top', 'bottom']} header={header}>
        <EmptyState
          icon="checkmark-done"
          title="Sale sent"
          description="Your wallet submitted the transaction. SOL usually lands in a few seconds."
          action={
            <View className="gap-2">
              <Button onPress={() => router.back()}>
                <Button.Label>Done</Button.Label>
              </Button>
              <Button variant="secondary" onPress={() => Linking.openURL(`https://solscan.io/tx/${phase.signature}`)}>
                <Button.Label>View on Solscan</Button.Label>
              </Button>
            </View>
          }
        />
      </Screen>
    )
  }

  if (!owner || !connected) {
    return (
      <Screen edges={['top', 'bottom']} header={header}>
        <EmptyState
          icon="wallet-outline"
          title="Connect a wallet to sell"
          description="Gecko Lens reads your balance from the wallet you connect on the Wallet tab."
          action={
            <Button variant="secondary" onPress={() => router.replace('/profile')}>
              <Button.Label>Go to Wallet</Button.Label>
            </Button>
          }
        />
      </Screen>
    )
  }

  const empty = balance.data && balance.data.rawAmount === '0'
  const amount = balance.data ? (balance.data.amount * pct) / 100 : null
  const solOut = quote.data ? Number(quote.data.outAmount) / 1e9 : null
  const impactPct = quote.data ? Math.abs(Number(quote.data.priceImpactPct) * 100) : null
  const label =
    phase.kind === 'connecting'
      ? 'Connecting wallet…'
      : phase.kind === 'building'
        ? 'Preparing sale…'
        : phase.kind === 'signing'
          ? 'Approve in your wallet…'
          : `Sell ${pct}% of ${symbol}`

  return (
    <Screen
      edges={['top']}
      header={header}
      footer={
        <SafeAreaView edges={['bottom']} className="gap-2 border-t border-border bg-background px-5 pt-3">
          <Button size="lg" isDisabled={!quote.data || busy || !!empty} onPress={() => quote.data && sell(quote.data)}>
            {busy ? (
              <Spinner size="sm" color={accentForeground} />
            ) : (
              <Ionicons name="arrow-undo" size={18} color={accentForeground} />
            )}
            <Button.Label>{label}</Button.Label>
          </Button>
          <Text className="pb-2 text-center text-[11px] leading-4 text-muted">
            Your wallet signs and sends via Mobile Wallet Adapter. Gecko Lens never holds your funds. Not financial
            advice.
          </Text>
        </SafeAreaView>
      }
    >
      <View className="gap-3">
        <Text className="px-1 text-xs font-semibold uppercase tracking-[1.5px] text-muted">How much to sell</Text>
        <TagGroup
          selectionMode="single"
          size="lg"
          selectedKeys={new Set([String(pct)])}
          onSelectionChange={(keys) => {
            const key = [...keys][0]
            if (key != null) setPct(Number(key))
          }}
        >
          <TagGroup.List>
            {PERCENTS.map((p) => (
              <TagGroup.Item key={p} id={String(p)}>
                {p === 100 ? 'All' : `${p}%`}
              </TagGroup.Item>
            ))}
          </TagGroup.List>
        </TagGroup>
      </View>

      <Card className="gap-3">
        {balance.isLoading ? (
          <Skeleton className="h-5 w-1/2 rounded-md" />
        ) : balance.error ? (
          <Text className="text-sm text-danger">Couldn't read your balance: {(balance.error as Error).message}</Text>
        ) : empty ? (
          <Text className="text-sm text-muted">This wallet doesn't hold any {symbol}.</Text>
        ) : (
          <>
            <Row label="You sell" value={amount != null ? `${tokens(amount)} ${symbol}` : '—'} />
            <Separator />
            <Row
              label="You get about"
              value={quote.isLoading ? '…' : solOut != null ? `${solOut.toFixed(4)} SOL` : '—'}
            />
            <Row label="Price impact" value={impactPct != null ? `${impactPct.toFixed(2)}%` : '—'} />
          </>
        )}
      </Card>

      {impactPct != null && impactPct > 5 ? (
        <Alert status="warning">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>Thin liquidity</Alert.Title>
            <Alert.Description>
              Selling this much moves the price {impactPct.toFixed(0)}%. Try a smaller part.
            </Alert.Description>
          </Alert.Content>
        </Alert>
      ) : null}

      {quote.error ? (
        <Alert status="danger">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>No route to SOL</Alert.Title>
            <Alert.Description>{(quote.error as Error).message}</Alert.Description>
          </Alert.Content>
        </Alert>
      ) : null}

      {phase.kind === 'error' ? (
        <Alert status="danger">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>Sale didn’t go through</Alert.Title>
            <Alert.Description>{phase.message}</Alert.Description>
          </Alert.Content>
        </Alert>
      ) : null}
    </Screen>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row items-center justify-between">
      <Text className="text-sm text-muted">{label}</Text>
      <Text className="text-[15px] font-semibold text-foreground">{value}</Text>
    </View>
  )
}
