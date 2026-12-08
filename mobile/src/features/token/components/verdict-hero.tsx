import { Ionicons } from '@expo/vector-icons'
import { Card, useThemeColor } from 'heroui-native'
import { Text, View } from 'react-native'
import { cn } from '@/lib/utils'
import type { ScanResult } from '../types'
import { VERDICT } from '../verdict'
import { ScoreRing } from './score-ring'

const BORDER = {
  danger: 'border-danger/40',
  warning: 'border-warning/40',
  success: 'border-success/40',
  default: 'border-border',
}
const SOFT = { danger: 'bg-danger/10', warning: 'bg-warning/10', success: 'bg-success/10', default: 'bg-default' }
const TEXT = { danger: 'text-danger', warning: 'text-warning', success: 'text-success', default: 'text-muted' }

export function VerdictHero({ data }: { data: ScanResult }) {
  const v = VERDICT[data.verdict]
  const [danger, warning, success, muted] = useThemeColor(['danger', 'warning', 'success', 'muted'])
  const color = { danger, warning, success, default: muted }[v.tone]
  const red = data.reasons.filter((r) => r.level === 'red').length
  const amber = data.reasons.filter((r) => r.level === 'amber').length
  const green = data.reasons.filter((r) => r.level === 'green').length

  return (
    <Card className={cn('overflow-hidden border-2 p-0', BORDER[v.tone])}>
      <View className={cn('flex-row items-center gap-4 p-5', SOFT[v.tone])}>
        <View className="flex-1 gap-1">
          <View className="flex-row items-center gap-1.5">
            <Ionicons name={v.icon} size={16} color={color} />
            <Text className={cn('text-xs font-bold uppercase tracking-[2px]', TEXT[v.tone])}>Verdict</Text>
          </View>
          <Text className={cn('font-display text-[34px] leading-10', TEXT[v.tone])}>{v.label}</Text>
          <Text className="text-sm leading-5 text-foreground">{v.line}</Text>
        </View>
        <ScoreRing score={data.score} tone={v.tone} />
      </View>
      <View className="flex-row justify-around border-t border-border py-3">
        <Tally n={red} label="red flags" className="text-danger" />
        <Tally n={amber} label="warnings" className="text-warning" />
        <Tally n={green} label="good signs" className="text-success" />
      </View>
    </Card>
  )
}

function Tally({ n, label, className }: { n: number; label: string; className: string }) {
  return (
    <View className="items-center">
      <Text className={cn('font-display text-xl', n ? className : 'text-muted')}>{n}</Text>
      <Text className="text-[11px] text-muted">{label}</Text>
    </View>
  )
}
