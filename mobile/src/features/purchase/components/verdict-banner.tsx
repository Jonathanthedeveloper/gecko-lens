import { Ionicons } from '@expo/vector-icons'
import { useThemeColor } from 'heroui-native'
import { Text, View } from 'react-native'
import type { Verdict } from '@/features/token/types'
import { VERDICT } from '@/features/token/verdict'
import { cn } from '@/lib/utils'

/** One-line reminder of the verdict above the buy form (nothing for "looks OK": no nagging when it's fine). */
export function VerdictBanner({ verdict }: { verdict: Verdict }) {
  const [danger, warning] = useThemeColor(['danger', 'warning'])
  if (verdict === 'ok') return null
  const v = VERDICT[verdict]
  const bad = verdict === 'avoid'
  return (
    <View
      accessibilityRole="alert"
      className={cn(
        'flex-row items-center gap-3 rounded-2xl border px-3.5 py-3',
        bad ? 'border-danger/30 bg-danger/10' : 'border-warning/40 bg-warning/10',
      )}
    >
      <Ionicons name={v.icon} size={22} color={bad ? danger : warning} />
      <View className="flex-1">
        <Text className="font-display-semibold text-[15px] text-foreground">{v.headline}</Text>
        <Text className="text-[13px] leading-4.5 text-muted">{v.line}</Text>
      </View>
    </View>
  )
}
