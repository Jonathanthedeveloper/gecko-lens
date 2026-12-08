import { Ionicons } from '@expo/vector-icons'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toUint8Array } from 'js-base64'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Button, Card, Chip, Spinner, useThemeColor } from 'heroui-native'
import { useState } from 'react'
import { Linking, Pressable, Text, View } from 'react-native'
import { Screen } from '@/components/layout/screen'
import { useSeekerWallet } from '@/components/providers/seeker-wallet-provider'
import { VerdictBadge } from '@/features/token/components/verdict-badge'
import { api } from '@/lib/api'
import { SOL_MINT } from '@/lib/config'
import { walletErrorMessage } from '@/lib/wallet-errors'
import type { ScanResult, Verdict } from '@/features/token/types'

const AMOUNTS = [0.01, 0.05, 0.1, 0.25]

type Phase = { kind: 'idle' } | { kind: 'connecting' | 'building' | 'signing' } | { kind: 'done'; signature: string } | { kind: 'error'; message: string }

export default function BuyScreen() {
  const { mint, symbol, verdict } = useLocalSearchParams<{ mint: string; symbol: string; verdict: Verdict }>()
  const router = useRouter()
  const qc = useQueryClient()
  const wallet = useSeekerWallet()
  const [foreground, success] = useThemeColor(['foreground', 'success'])
  const [amount, setAmount] = useState(0.05)
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' })
  const scan = qc.getQueryData<ScanResult>(['scan', mint])

  // Quote first (no wallet needed), refreshed every 15s while the sheet is open.
  const quote = useQuery({
    queryKey: ['quote', mint, amount],
    queryFn: () => api.swapQuote({ inputMint: SOL_MINT, outputMint: mint, amount: String(Math.round(amount * 1e9)) }),
    refetchInterval: 15_000,
    retry: false,
  })

  async function buy() {
    if (!quote.data) return
    try {
      setPhase({ kind: 'connecting' })
      const account = wallet.account ?? (await wallet.connect())
      setPhase({ kind: 'building' })
      const fresh = await quote.refetch()
      const { swapTransaction } = await api.swapBuild(account.address, fresh.data ?? quote.data)
      setPhase({ kind: 'signing' })
      const signature = await wallet.signAndSendTransaction(toUint8Array(swapTransaction))
      setPhase({ kind: 'done', signature })
    } catch (e) {
      setPhase({ kind: 'error', message: walletErrorMessage(e) })
    }
  }

  const q = quote.data
  const impactPct = q ? Math.abs(Number(q.priceImpactPct) * 100) : null
  const outTokens =
    q && scan?.decimals != null
      ? (Number(q.outAmount) / 10 ** scan.decimals).toLocaleString('en-US', { maximumFractionDigits: 2 })
      : null
  const route = q?.routePlan.map((r) => r.swapInfo.label).filter(Boolean).join(' → ')
  const busy = phase.kind === 'connecting' || phase.kind === 'building' || phase.kind === 'signing'

  return (
    <Screen edges={['top', 'bottom']}>
      <View className="flex-row items-center justify-between pt-2">
        <Text className="text-2xl font-bold text-foreground">Buy {symbol}</Text>
        <Pressable onPress={() => router.back()} hitSlop={12} accessibilityLabel="Close">
          <Ionicons name="close" size={26} color={foreground} />
        </Pressable>
      </View>

      {verdict !== 'ok' ? <VerdictBadge verdict={verdict} /> : null}

      {phase.kind === 'done' ? (
        <Card>
          <Card.Body className="items-center gap-3 py-6">
            <Ionicons name="checkmark-circle" size={56} color={success} />
            <Text className="text-xl font-bold text-foreground">Swap sent</Text>
            <Text className="text-center text-sm text-muted">Your wallet submitted the transaction. It usually confirms in a few seconds.</Text>
            <Button variant="secondary" onPress={() => Linking.openURL(`https://solscan.io/tx/${phase.signature}`)}>
              <Button.Label>View on Solscan</Button.Label>
            </Button>
            <Button onPress={() => router.back()}>
              <Button.Label>Done</Button.Label>
            </Button>
          </Card.Body>
        </Card>
      ) : (
        <Card>
          <Card.Body className="gap-4">
            <Text className="text-sm text-muted">You pay (SOL, mainnet)</Text>
            <View className="flex-row flex-wrap gap-2">
              {AMOUNTS.map((a) => (
                <Chip
                  key={a}
                  variant={a === amount ? 'primary' : 'secondary'}
                  color={a === amount ? 'accent' : 'default'}
                  onPress={() => {
                    setAmount(a)
                    setPhase({ kind: 'idle' })
                  }}
                >
                  <Chip.Label>{a} SOL</Chip.Label>
                </Chip>
              ))}
            </View>

            <View className="gap-1 rounded-2xl bg-surface-secondary p-3">
              {quote.isLoading ? (
                <View className="flex-row items-center gap-2">
                  <Spinner size="sm" />
                  <Text className="text-sm text-muted">Getting best price from Jupiter…</Text>
                </View>
              ) : quote.error ? (
                <Text className="text-sm text-danger">{(quote.error as Error).message}</Text>
              ) : q ? (
                <>
                  {outTokens ? <Row k="You get about" v={`${outTokens} ${symbol}`} /> : null}
                  <Row k="Price impact" v={`${impactPct!.toFixed(2)}%`} warn={impactPct! > 3} />
                  <Row k="Max slippage" v={`${(q.slippageBps / 100).toFixed(1)}%`} />
                  {route ? <Row k="Route" v={route} /> : null}
                </>
              ) : null}
            </View>

            {phase.kind === 'error' ? <Text className="text-sm text-danger">{phase.message}</Text> : null}

            <Button size="lg" isDisabled={!q || busy} onPress={buy}>
              {busy ? <Spinner size="sm" color="white" /> : null}
              <Button.Label>
                {phase.kind === 'connecting'
                  ? 'Connecting wallet…'
                  : phase.kind === 'building'
                    ? 'Preparing swap…'
                    : phase.kind === 'signing'
                      ? 'Approve in your wallet…'
                      : wallet.account
                        ? `Buy with ${amount} SOL`
                        : 'Connect wallet & buy'}
              </Button.Label>
            </Button>
          </Card.Body>
        </Card>
      )}

      <Text className="text-center text-xs text-muted">
        Routed by Jupiter. Your wallet signs and sends the swap via Mobile Wallet Adapter; Gecko Lens never holds your funds. Not
        financial advice.
      </Text>
    </Screen>
  )
}

function Row({ k, v, warn }: { k: string; v: string; warn?: boolean }) {
  return (
    <View className="flex-row justify-between gap-4">
      <Text className="text-sm text-muted">{k}</Text>
      <Text className={`flex-shrink text-right text-sm font-semibold ${warn ? 'text-danger' : 'text-foreground'}`}>{v}</Text>
    </View>
  )
}
