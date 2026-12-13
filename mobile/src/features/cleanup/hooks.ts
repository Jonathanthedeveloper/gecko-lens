import { useQuery, useQueryClient } from '@tanstack/react-query'
import * as Haptics from 'expo-haptics'
import { useState } from 'react'
import { useSeekerWallet } from '@/components/providers/seeker-wallet-provider'
import { refreshBalancesAfterTrade } from '@/features/wallet/hooks'
import { api } from '@/lib/api'
import { walletErrorMessage } from '@/lib/wallet-errors'
import { usePreferencesStore } from '@/stores/preferences'
import { cleanupBatches } from './build'
import type { CleanupPlan } from './types'

export function useCleanupPlan(owner: string | undefined) {
  return useQuery({
    queryKey: ['cleanup', owner],
    queryFn: () => api.cleanupPlan(owner!),
    enabled: !!owner,
    staleTime: 30_000,
  })
}

export type CleanupPhase =
  | { kind: 'idle' }
  | { kind: 'signing'; done: number; total: number }
  | { kind: 'done'; closed: number; signatures: string[] }
  /** Some batches went through before it stopped: `closed` accounts are already gone. */
  | { kind: 'error'; message: string; closed: number }

/** Closes the empty accounts batch by batch; each batch is its own transaction the wallet approves. */
export function useCleanup(plan: CleanupPlan | undefined) {
  const wallet = useSeekerWallet()
  const qc = useQueryClient()
  const [phase, setPhase] = useState<CleanupPhase>({ kind: 'idle' })

  async function run() {
    if (!plan || !wallet.account || wallet.account.address !== plan.owner) return
    const batches = cleanupBatches(plan)
    const signatures: string[] = []
    let closed = 0
    try {
      for (const [i, batch] of batches.entries()) {
        setPhase({ kind: 'signing', done: i, total: batches.length })
        signatures.push(await wallet.sendTransactions(batch.instructions))
        closed += batch.accounts
      }
      if (usePreferencesStore.getState().haptics) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
      }
      setPhase({ kind: 'done', closed, signatures })
    } catch (e) {
      setPhase({ kind: 'error', message: walletErrorMessage(e), closed })
    } finally {
      // Whatever landed, the list changed: refetch it past the proxy's 30s cache.
      refreshBalancesAfterTrade(qc)
      qc.invalidateQueries({ queryKey: ['cleanup'] })
    }
  }

  return { phase, setPhase, run, busy: phase.kind === 'signing' }
}
