import { useQuery, useQueryClient } from '@tanstack/react-query'
import * as Haptics from 'expo-haptics'
import { toUint8Array } from 'js-base64'
import { useState } from 'react'
import { useSeekerWallet } from '@/components/providers/seeker-wallet-provider'
import { scanKey } from '@/features/token/hooks'
import { refreshBalancesAfterTrade } from '@/features/wallet/hooks'
import type { ScanResult } from '@/features/token/types'
import { api } from '@/lib/api'
import { SOL_MINT } from '@/lib/config'
import { walletErrorMessage } from '@/lib/wallet-errors'
import { usePreferencesStore } from '@/stores/preferences'
import type { SwapQuote } from './types'

export { formatTokenAmount, parseTokenAmount, sellAmount, toRawAmount } from './amounts'

export type BuyPhase =
  | { kind: 'idle' }
  | { kind: 'connecting' | 'building' | 'signing' }
  | { kind: 'done'; signature: string }
  | { kind: 'error'; message: string }

/**
 * Jupiter quote for `rawAmount` of `inputMint` → `mint`; no wallet needed. Refreshes every 15s while mounted.
 * `inputMint` is SOL or any token the wallet holds.
 */
export function usePurchaseQuote(inputMint: string, mint: string, rawAmount: string | null) {
  const slippageBps = usePreferencesStore((s) => s.slippageBps)
  return useQuery({
    queryKey: ['quote', inputMint, mint, rawAmount, slippageBps],
    queryFn: () =>
      api.swapQuote({
        inputMint,
        outputMint: mint,
        amount: rawAmount!,
        slippageBps: String(slippageBps),
      }),
    refetchInterval: 15_000,
    retry: false,
    enabled: rawAmount != null && rawAmount !== '0',
  })
}

/** Human-readable view of a quote, using the token decimals from the cached scan. */
export function useQuoteSummary(mint: string, q: SwapQuote | undefined) {
  const scan = useQueryClient().getQueryData<ScanResult>(scanKey(mint))
  if (!q) return null
  const impactPct = Math.abs(Number(q.priceImpactPct) * 100)
  const outTokens = scan?.decimals != null ? Number(q.outAmount) / 10 ** scan.decimals : null
  const route = q.routePlan
    .map((r) => r.swapInfo.label)
    .filter(Boolean)
    .join(' → ')
  return { impactPct, outTokens, route, slippagePct: q.slippageBps / 100 }
}

/** Connect (if needed) → fresh quote → proxy builds the swap tx → wallet signs and sends via MWA. */
export function useBuy(refetchQuote: () => Promise<{ data?: SwapQuote }>) {
  const wallet = useSeekerWallet()
  const qc = useQueryClient()
  const [phase, setPhase] = useState<BuyPhase>({ kind: 'idle' })

  async function buy(current: SwapQuote) {
    try {
      setPhase({ kind: 'connecting' })
      const account = wallet.account ?? (await wallet.connect())
      setPhase({ kind: 'building' })
      const fresh = await refetchQuote()
      const { swapTransaction } = await api.swapBuild(account.address, fresh.data ?? current)
      setPhase({ kind: 'signing' })
      const signature = await wallet.signAndSendTransaction(toUint8Array(swapTransaction))
      if (usePreferencesStore.getState().haptics) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
      }
      refreshBalancesAfterTrade(qc)
      setPhase({ kind: 'done', signature })
    } catch (e) {
      setPhase({ kind: 'error', message: walletErrorMessage(e) })
    }
  }

  const busy = phase.kind === 'connecting' || phase.kind === 'building' || phase.kind === 'signing'
  return { phase, setPhase, buy, busy, connected: !!wallet.account }
}

/** Jupiter quote for selling `rawAmount` of `mint` back to SOL. */
export function useSellQuote(mint: string, rawAmount: string | null) {
  const slippageBps = usePreferencesStore((s) => s.slippageBps)
  return useQuery({
    queryKey: ['sell-quote', mint, rawAmount, slippageBps],
    queryFn: () =>
      api.swapQuote({ inputMint: mint, outputMint: SOL_MINT, amount: rawAmount!, slippageBps: String(slippageBps) }),
    refetchInterval: 15_000,
    retry: false,
    enabled: rawAmount != null && rawAmount !== '0',
  })
}
