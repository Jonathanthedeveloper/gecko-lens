import { Button, Card, Chip, ControlField, Description, Label, Separator, Spinner, useThemeColor } from 'heroui-native'
import { useNotify } from '@/hooks/notify'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { useHasPerk } from '@/features/seeker/hooks'
import { useAlertsStore } from '@/stores/alerts'
import { ensureNotificationPermission, showAlert } from '../notifications'
import { runAlertCheck } from '../task'

const THRESHOLDS = [10, 20, 30, 50]

export function AlertsCard() {
  const toast = useNotify()
  const enabled = useAlertsStore((s) => s.enabled)
  const setEnabled = useAlertsStore((s) => s.setEnabled)
  const thresholdPct = useAlertsStore((s) => s.thresholdPct)
  const setThresholdPct = useAlertsStore((s) => s.setThresholdPct)
  const lastRunAt = useAlertsStore((s) => s.lastRunAt)
  const includeHoldings = useAlertsStore((s) => s.includeHoldings)
  const setIncludeHoldings = useAlertsStore((s) => s.setIncludeHoldings)
  const ownershipAlerts = useAlertsStore((s) => s.ownershipAlerts)
  const setOwnershipAlerts = useAlertsStore((s) => s.setOwnershipAlerts)
  const heldCount = useAlertsStore((s) => s.heldTokens.length)
  const priority = useHasPerk('priority-alerts')
  const [checking, setChecking] = useState(false)
  const accent = useThemeColor('accent')

  async function toggle(next: boolean) {
    if (next && !(await ensureNotificationPermission())) {
      toast.show({
        variant: 'warning',
        label: 'Notifications are off',
        description: 'Allow notifications for Gecko Lens in system settings.',
      })
      return
    }
    setEnabled(next)
  }

  async function checkNow() {
    setChecking(true)
    try {
      const alerts = await runAlertCheck()
      toast.show({
        variant: alerts.length ? 'success' : 'default',
        label: alerts.length ? `${alerts.length} alert${alerts.length > 1 ? 's' : ''} sent` : 'No big moves',
        description: alerts.length ? undefined : `Nothing moved ${thresholdPct}% since the last alert.`,
      })
    } catch (e) {
      toast.show({ variant: 'danger', label: 'Check failed', description: (e as Error).message })
    } finally {
      setChecking(false)
    }
  }

  return (
    <Card className="gap-4">
      <ControlField isSelected={enabled} onSelectedChange={toggle}>
        <View className="flex-1">
          <Label>Alerts</Label>
          <Description>Price moves, liquidity pulls, verdict changes and big holders selling. Android checks about every 15 minutes.</Description>
        </View>
        <ControlField.Indicator />
      </ControlField>
      {enabled ? (
        <>
          <Separator />
          <View className="gap-3">
            <Text className="text-sm text-foreground">Alert me when price moves</Text>
            <View className="flex-row flex-wrap gap-2">
              {THRESHOLDS.map((t) => (
                <Chip
                  key={t}
                  variant={t === thresholdPct ? 'primary' : 'secondary'}
                  color={t === thresholdPct ? 'accent' : 'default'}
                  onPress={() => setThresholdPct(t)}
                >
                  <Chip.Label>±{t}%</Chip.Label>
                </Chip>
              ))}
            </View>
          </View>
          <Separator />
          <ControlField isSelected={includeHoldings} onSelectedChange={setIncludeHoldings}>
            <View className="flex-1">
              <Label>Tokens I hold</Label>
              <Description>
                {heldCount
                  ? `Also watch your ${heldCount} biggest holdings (worth $5+), not just your watchlist.`
                  : 'Also watch your biggest holdings. Open Wallet health once so Gecko Lens knows what you hold.'}
              </Description>
            </View>
            <ControlField.Indicator />
          </ControlField>
          <ControlField isSelected={ownershipAlerts} onSelectedChange={setOwnershipAlerts}>
            <View className="flex-1">
              <Label>Developer & whale sells</Label>
              <Description>
                Warn when the developer sells half their stake, the largest wallet drops 5+ points, or 15% of holders
                leave.
              </Description>
            </View>
            <ControlField.Indicator />
          </ControlField>
          <Separator />
          <Text className="text-xs leading-4 text-muted">
            {priority
              ? 'Priority alerts: as a Seeker Genesis holder, 10 tokens get a full re-check each run, rotating through your list.'
              : 'Price and liquidity are checked for every token each run. Verdicts and ownership are re-checked for 3 tokens per run, rotating through your list. Seeker Genesis holders get 10.'}
          </Text>
          <View className="flex-row gap-2">
            <Button variant="secondary" size="sm" className="flex-1" isDisabled={checking} onPress={checkNow}>
              {checking ? <Spinner size="sm" color={accent} /> : null}
              <Button.Label>Check now</Button.Label>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="flex-1"
              onPress={() =>
                showAlert({
                  mint: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
                  symbol: 'BONK',
                  kind: 'pump',
                  title: 'Test alert',
                  body: 'This is what a Gecko Lens alert looks like. Tap to open the token.',
                })
              }
            >
              <Button.Label>Send test</Button.Label>
            </Button>
          </View>
          {lastRunAt ? (
            <Text className="text-[11px] text-muted">Last checked {new Date(lastRunAt).toLocaleTimeString()}</Text>
          ) : null}
        </>
      ) : null}
    </Card>
  )
}
