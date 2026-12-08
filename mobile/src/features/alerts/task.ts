import * as BackgroundTask from 'expo-background-task'
import * as TaskManager from 'expo-task-manager'
import type { Verdict } from '@/features/token/types'
import { api } from '@/lib/api'
import { useAlertsStore } from '@/stores/alerts'
import { useSeekerStore } from '@/stores/seeker'
import { useWatchlistStore } from '@/stores/watchlist'
import { evaluateAlerts } from './logic'
import { showAlert } from './notifications'
import type { PriceAlert } from './types'
import { refreshWidget } from '@/features/widget/refresh'

export const ALERTS_TASK = 'gecko-lens-price-alerts'
/** Android WorkManager won't run more often than every 15 minutes. */
const INTERVAL_MINUTES = 15
/** Verdict re-checks per run: everyone gets a few, Seeker Genesis holders get more. */
const VERDICT_RECHECKS = 3
const PRIORITY_VERDICT_RECHECKS = 10
const RISK = { avoid: 0, caution: 1, ok: 2 } as const

/**
 * Checks watched tokens and fires local notifications. Prices and pool liquidity come from one
 * CoinGecko onchain call, so liquidity pulls are caught for everyone. Verdicts are re-checked for
 * the riskiest tokens first; Seeker Genesis holders ("priority-alerts" perk) get more re-checks.
 */
export async function runAlertCheck({ notify = true } = {}): Promise<PriceAlert[]> {
  const tokens = useWatchlistStore.getState().tokens
  const { thresholdPct, baselines, setBaselines, setLastRunAt } = useAlertsStore.getState()
  if (!tokens.length) return []

  const prices = await api.prices(
    tokens.map((t) => t.mint),
    { liquidity: true },
  )
  const priority = useSeekerStore.getState().status?.perks.includes('priority-alerts')
  const recheck = [...tokens]
    .sort((a, b) => RISK[a.verdict] - RISK[b.verdict])
    .slice(0, priority ? PRIORITY_VERDICT_RECHECKS : VERDICT_RECHECKS)
  const verdicts: Record<string, Verdict> = {}
  const scans = await Promise.allSettled(recheck.map((t) => api.scan(t.mint)))
  for (const s of scans) if (s.status === 'fulfilled') verdicts[s.value.mint] = s.value.verdict

  const result = evaluateAlerts({ tokens, prices, baselines, thresholdPct, verdicts })
  setBaselines(result.baselines)
  setLastRunAt(Date.now())
  if (notify) for (const a of result.alerts) await showAlert(a)
  await refreshWidget()
  return result.alerts
}

// Must be defined at module scope so the OS can run it when the app is in the background.
TaskManager.defineTask(ALERTS_TASK, async () => {
  try {
    if (!useAlertsStore.getState().enabled) return BackgroundTask.BackgroundTaskResult.Success
    await runAlertCheck()
    return BackgroundTask.BackgroundTaskResult.Success
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed
  }
})

export async function syncAlertsTask(enabled: boolean) {
  const registered = await TaskManager.isTaskRegisteredAsync(ALERTS_TASK)
  if (enabled && !registered) await BackgroundTask.registerTaskAsync(ALERTS_TASK, { minimumInterval: INTERVAL_MINUTES })
  if (!enabled && registered) await BackgroundTask.unregisterTaskAsync(ALERTS_TASK)
}
