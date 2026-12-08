import { Ionicons } from '@expo/vector-icons'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Alert, Button, Spinner, useThemeColor } from 'heroui-native'
import { useState } from 'react'
import { Linking, Text, View } from 'react-native'
import { SafeAreaView } from '@/components/layout/safe-area-view'
import { PageHeader } from '@/components/layout/page-header'
import { Screen } from '@/components/layout/screen'
import { EmptyState } from '@/components/ui/empty-state'
import { AmountPicker } from '@/features/swap/components/amount-picker'
import { QuoteSummary } from '@/features/swap/components/quote-summary'
import { useBuy, useQuoteSummary, useSwapQuote } from '@/features/swap/hooks'
import type { Verdict } from '@/features/token/types'
import { VERDICT } from '@/features/token/verdict'
import { usePreferencesStore } from '@/stores/preferences'

export default function BuyScreen() {
  const { mint, symbol, verdict } = useLocalSearchParams<{ mint: string; symbol: string; verdict: Verdict }>()
  const router = useRouter()
  const accentForeground = useThemeColor('accent-foreground')
  const [amount, setAmount] = useState(usePreferencesStore.getState().defaultBuySol)
  const quote = useSwapQuote(mint, amount)
  const summary = useQuoteSummary(mint, quote.data)
  const { phase, setPhase, buy, busy, connected } = useBuy(quote.refetch)
  const v = VERDICT[verdict ?? 'caution']

  if (phase.kind === 'done') {
    return (
      <Screen edges={['top', 'bottom']} header={<PageHeader back="close" title={`Buy ${symbol}`} />}>
        <EmptyState
          icon="checkmark-done"
          title="Swap sent"
          description="Your wallet submitted the transaction. It usually confirms in a few seconds."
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

  const label =
    phase.kind === 'connecting'
      ? 'Connecting wallet…'
      : phase.kind === 'building'
        ? 'Preparing swap…'
        : phase.kind === 'signing'
          ? 'Approve in your wallet…'
          : connected
            ? `Buy with ${amount} SOL`
            : 'Connect wallet & buy'

  return (
    <Screen
      edges={['top']}
      header={<PageHeader back="close" title={`Buy ${symbol}`} subtitle="Solana mainnet · routed by Jupiter" />}
      footer={
        <SafeAreaView edges={['bottom']} className="gap-2 border-t border-border bg-background px-5 pt-3">
          <Button
            size="lg"
            variant={verdict === 'avoid' ? 'danger' : 'primary'}
            isDisabled={!quote.data || busy}
            onPress={() => quote.data && buy(quote.data)}
          >
            {busy ? (
              <Spinner size="sm" color={accentForeground} />
            ) : (
              <Ionicons name="flash" size={18} color={accentForeground} />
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
      {verdict !== 'ok' ? (
        <Alert status={v.tone === 'danger' ? 'danger' : 'warning'}>
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>Verdict: {v.label}</Alert.Title>
            <Alert.Description>{v.line}</Alert.Description>
          </Alert.Content>
        </Alert>
      ) : null}

      <View className="gap-3">
        <Text className="px-1 text-xs font-semibold uppercase tracking-[1.5px] text-muted">You pay</Text>
        <AmountPicker
          value={amount}
          onChange={(a) => {
            setAmount(a)
            setPhase({ kind: 'idle' })
          }}
        />
      </View>

      <QuoteSummary
        symbol={symbol}
        loading={quote.isLoading}
        error={quote.error ? (quote.error as Error).message : undefined}
        summary={summary}
      />

      {phase.kind === 'error' ? (
        <Alert status="danger">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>Swap not sent</Alert.Title>
            <Alert.Description>{phase.message}</Alert.Description>
          </Alert.Content>
        </Alert>
      ) : null}
    </Screen>
  )
}
