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
          <Description>Price moves, liquidity pulls and verdict changes on your watchlist. Android checks about every 15 minutes.</Description>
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
          <Text className="text-xs leading-4 text-muted">
            {priority
              ? 'Liquidity pulls and verdict changes are on. Priority alerts: as a Seeker Genesis holder, up to 10 tokens get re-checked each run.'
              : 'You also hear when liquidity is pulled or a verdict changes (riskiest 3 tokens per run). Seeker Genesis holders get 10.'}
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
