import { Ionicons } from '@expo/vector-icons'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Alert, Button, Spinner, useThemeColor } from 'heroui-native'
import { useEffect, useState } from 'react'
import { Linking, Text, View } from 'react-native'
import { SafeAreaView } from '@/components/layout/safe-area-view'
import { PageHeader } from '@/components/layout/page-header'
import { Screen } from '@/components/layout/screen'
import { EmptyState } from '@/components/ui/empty-state'
import { Reveal } from '@/components/ui/motion'
import { AmountPicker } from '@/features/purchase/components/amount-picker'
import { QuoteSummary } from '@/features/purchase/components/quote-summary'
import { useBuy, useQuoteSummary, usePurchaseQuote } from '@/features/purchase/hooks'
import type { Verdict } from '@/features/token/types'
import { VERDICT } from '@/features/token/verdict'
import { usePreferencesStore } from '@/stores/preferences'

export default function BuyScreen() {
  const { mint, symbol, verdict } = useLocalSearchParams<{ mint: string; symbol: string; verdict: Verdict }>()
  const router = useRouter()
  const accentForeground = useThemeColor('accent-foreground')
  const [amount, setAmount] = useState<number | null>(usePreferencesStore.getState().defaultBuySol)
  const quotedAmount = useDebounced(amount, 400)
  const quote = usePurchaseQuote(mint, quotedAmount)
  const settled = quotedAmount === amount
  const summary = useQuoteSummary(mint, quote.data)
  const { phase, setPhase, buy, busy, connected } = useBuy(quote.refetch)
  const v = VERDICT[verdict ?? 'caution']

  if (phase.kind === 'done') {
    return (
      <Screen edges={['top', 'bottom']} header={<PageHeader back="close" title={`Buy ${symbol}`} />}>
        <Reveal>
          <EmptyState
            icon="checkmark-done"
            title="Purchase sent"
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
        </Reveal>
      </Screen>
    )
  }

  const label =
    phase.kind === 'connecting'
      ? 'Connecting wallet…'
      : phase.kind === 'building'
        ? 'Preparing purchase…'
        : phase.kind === 'signing'
          ? 'Approve in your wallet…'
          : connected
            ? amount == null
              ? 'Enter an amount'
              : `Buy with ${amount} SOL`
            : 'Connect wallet & buy'

  return (
    <Screen
      edges={['top']}
      header={<PageHeader back="close" title={`Buy ${symbol}`} subtitle="Pay with SOL · best price via Jupiter" />}
      footer={
        <SafeAreaView edges={['bottom']} className="gap-2 border-t border-border bg-background px-5 pt-3">
          <Button
            size="lg"
            variant={verdict === 'avoid' ? 'danger' : 'primary'}
            isDisabled={!quote.data || !settled || amount == null || busy}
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
        loading={quote.isLoading || (!settled && amount != null)}
        error={quote.error ? (quote.error as Error).message : undefined}
        summary={summary}
      />

      {phase.kind === 'error' ? (
        <Alert status="danger">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>Purchase didn’t go through</Alert.Title>
            <Alert.Description>{phase.message}</Alert.Description>
          </Alert.Content>
        </Alert>
      ) : null}
    </Screen>
  )
}

/** `value`, but only after it has stopped changing for `ms` (so typing doesn't fire a quote per keystroke). */
function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return v
}
