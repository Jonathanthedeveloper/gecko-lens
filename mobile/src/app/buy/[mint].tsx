import { Ionicons } from '@expo/vector-icons'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Alert, Button, Spinner, useThemeColor } from 'heroui-native'
import { useEffect, useState } from 'react'
import { Linking, Text, View } from 'react-native'
import { SafeAreaView } from '@/components/layout/safe-area-view'
import { PageHeader } from '@/components/layout/page-header'
import { Screen } from '@/components/layout/screen'
import { useSeekerWallet } from '@/components/providers/seeker-wallet-provider'
import { EmptyState } from '@/components/ui/empty-state'
import { exceeds, formatTokenAmount, MIN_SOL_FOR_FEES_RAW, toRawAmount } from '@/features/purchase/amounts'
import { PayPicker, payableOf, SOL_FALLBACK, symbolOf, type PayHint } from '@/features/purchase/components/pay-picker'
import { QuoteDetails, ReceiveCard, SwapArrow } from '@/features/purchase/components/quote-summary'
import { VerdictBanner } from '@/features/purchase/components/verdict-banner'
import { useBuy, useQuoteSummary, usePurchaseQuote } from '@/features/purchase/hooks'
import type { Verdict } from '@/features/token/types'
import { useSpendableTokens } from '@/features/wallet/hooks'
import { SOL_MINT } from '@/lib/config'
import { usePreferencesStore } from '@/stores/preferences'

export default function BuyScreen() {
  const { mint, symbol, verdict } = useLocalSearchParams<{ mint: string; symbol: string; verdict: Verdict }>()
  const router = useRouter()
  const accentForeground = useThemeColor('accent-foreground')
  const owner = useSeekerWallet().account?.address
  const defaultSol = usePreferencesStore((s) => s.defaultBuySol)
  const spendableQuery = useSpendableTokens(owner)
  const spendable = spendableQuery.data
  const balanceKnown = !!spendable
  // Pay with SOL or any token the wallet holds; never the token being bought.
  const held = spendable?.filter((t) => t.mint !== mint) ?? []
  const tokens = held.length ? held : [SOL_FALLBACK]
  const [inputMint, setInputMint] = useState(SOL_MINT)
  const selected = tokens.find((t) => t.mint === inputMint) ?? tokens[0] ?? SOL_FALLBACK
  const [raw, setRaw] = useState<string | null>(() => toRawAmount(defaultSol, 9))
  const quotedRaw = useDebounced(raw, 400, selected.mint)
  const quote = usePurchaseQuote(selected.mint, mint, quotedRaw)
  const settled = quotedRaw === raw
  // Checked here, before the wallet: more than the balance (or SOL's fee reserve) would only fail on-chain.
  const payable = payableOf(selected, balanceKnown)
  const tooMuch = raw != null && payable != null && exceeds(raw, payable)
  const solHeld = spendable?.find((t) => t.mint === SOL_MINT)?.rawAmount ?? '0'
  const lowSolForFees = balanceKnown && selected.mint !== SOL_MINT && BigInt(solHeld) < MIN_SOL_FOR_FEES_RAW
  const isSolPay = selected.mint === SOL_MINT
  const noFunds = balanceKnown && payable === '0'
  const hint: PayHint | null = !balanceKnown
    ? owner
      ? null
      : { tone: 'muted', text: 'Connect your wallet to pay with SOL or any token you hold.' }
    : noFunds
      ? {
          tone: 'warning',
          text: isSolPay ? 'This wallet has no SOL yet. Add some to buy.' : `You don’t hold any ${symbolOf(selected)}.`,
        }
      : tooMuch
        ? {
            tone: 'warning',
            text: `You can spend up to ${formatTokenAmount(payable!, selected.decimals)} ${symbolOf(selected)}${isSolPay ? ' (0.01 SOL stays back for fees)' : ''}.`,
          }
        : lowSolForFees
          ? { tone: 'warning', text: `Keep at least 0.003 SOL for network fees, or the purchase will fail.` }
          : null
  const summary = useQuoteSummary(mint, quote.data)
  const { phase, setPhase, buy, busy, connected } = useBuy(quote.refetch)

  if (phase.kind === 'done') {
    return (
      <Screen edges={['top', 'bottom']} header={<PageHeader back="close" title={`Buy ${symbol}`} />}>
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
      </Screen>
    )
  }

  const pay = raw != null ? `${formatTokenAmount(raw, selected.decimals)} ${symbolOf(selected)}` : null
  const label =
    phase.kind === 'connecting'
      ? 'Connecting wallet…'
      : phase.kind === 'building'
        ? 'Preparing purchase…'
        : phase.kind === 'signing'
          ? 'Approve in your wallet…'
          : !pay
            ? 'Enter an amount'
            : noFunds
              ? `Add ${symbolOf(selected)} to your wallet`
              : tooMuch
                ? `Not enough ${symbolOf(selected)}`
                : connected
                  ? `Buy with ${pay}`
                  : 'Connect wallet & buy'

  return (
    <Screen
      edges={['top']}
      header={
        <PageHeader back="close" title={`Buy ${symbol}`} subtitle="Pay with any token · best price via Jupiter" />
      }
      footer={
        <SafeAreaView edges={['bottom']} className="gap-2 border-t border-border bg-background px-5 pt-3">
          <Button
            size="lg"
            variant={verdict === 'avoid' ? 'danger' : 'primary'}
            isDisabled={!quote.data || !settled || raw == null || tooMuch || busy}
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
            Your wallet signs it. Gecko Lens never holds your funds.
          </Text>
        </SafeAreaView>
      }
    >
      <VerdictBanner verdict={verdict ?? 'caution'} />

      <View>
        <PayPicker
          key={selected.mint}
          tokens={tokens}
          selected={selected}
          onSelect={(next) => {
            setInputMint(next)
            setRaw(next === SOL_MINT ? toRawAmount(defaultSol, 9) : null)
            setPhase({ kind: 'idle' })
          }}
          raw={raw}
          onRaw={(next) => {
            setRaw(next)
            if (phase.kind === 'error') setPhase({ kind: 'idle' })
          }}
          balanceKnown={balanceKnown}
          loadingBalances={!!owner && spendableQuery.isLoading}
          hint={hint}
        />
        <SwapArrow />
        <ReceiveCard
          symbol={symbol}
          loading={quote.isLoading || (!settled && raw != null)}
          error={quote.error ? (quote.error as Error).message : undefined}
          outTokens={summary?.outTokens ?? null}
        />
      </View>

      <QuoteDetails loading={quote.isLoading || (!settled && raw != null)} summary={quote.error ? null : summary} />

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

/** `value`, but only after it has stopped changing for `ms` (so typing doesn't fire a quote per keystroke).
 *  A different `key` (e.g. the selected pay token) uses its own value immediately, never the previous key's. */
function useDebounced<T>(value: T, ms: number, key: string): T {
  const [state, setState] = useState({ value, key })
  useEffect(() => {
    const t = setTimeout(() => setState({ value, key }), ms)
    return () => clearTimeout(t)
  }, [value, ms, key])
  return state.key === key ? state.value : value
}
