import { Text, View } from 'react-native'
import type { Verdict } from '@/features/token/types'

export const VERDICT_COPY: Record<Verdict, { label: string; line: string; bg: string; fg: string }> = {
  avoid: { label: 'AVOID', line: 'Serious red flags. Most people should stay away.', bg: 'bg-danger', fg: 'text-danger-foreground' },
  caution: { label: 'CAUTION', line: 'Some warning signs. Only risk what you can lose.', bg: 'bg-warning', fg: 'text-warning-foreground' },
  ok: { label: 'LOOKS OK', line: 'No major red flags in the on-chain data.', bg: 'bg-success', fg: 'text-success-foreground' },
}

export function VerdictBadge({ verdict, score, size = 'lg' }: { verdict: Verdict; score?: number; size?: 'sm' | 'lg' }) {
  const v = VERDICT_COPY[verdict]
  if (size === 'sm') {
    return (
      <View className={`rounded-full px-2 py-0.5 ${v.bg}`}>
        <Text className={`text-[10px] font-bold tracking-wider ${v.fg}`}>{v.label}</Text>
      </View>
    )
  }
  return (
    <View className={`rounded-3xl px-5 py-4 ${v.bg}`}>
      <View className="flex-row items-baseline justify-between">
        <Text className={`text-3xl font-black tracking-widest ${v.fg}`}>{v.label}</Text>
        {score != null ? <Text className={`text-base font-semibold opacity-80 ${v.fg}`}>{score}/100</Text> : null}
      </View>
      <Text className={`mt-1 text-sm opacity-90 ${v.fg}`}>{v.line}</Text>
    </View>
  )
}
