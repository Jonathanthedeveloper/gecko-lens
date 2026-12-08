import { useThemeColor } from 'heroui-native'
import { Text, View } from 'react-native'
import Svg, { Circle } from 'react-native-svg'
import type { Tone } from '../verdict'

/** 0–100 safety score as a ring gauge. */
export function ScoreRing({ score, tone, size = 92 }: { score: number; tone: Tone; size?: number }) {
  const [track, danger, warning, success, muted] = useThemeColor([
    'surface-tertiary',
    'danger',
    'warning',
    'success',
    'muted',
  ])
  const color = { danger, warning, success, default: muted }[tone]
  const stroke = 9
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const value = Math.max(0, Math.min(100, score))
  return (
    <View style={{ width: size, height: size }} accessibilityLabel={`Safety score ${value} out of 100`}>
      <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${(c * value) / 100} ${c}`}
        />
      </Svg>
      <View className="absolute inset-0 items-center justify-center">
        <Text className="font-display text-[28px] leading-8 text-foreground">{value}</Text>
        <Text className="text-[10px] uppercase tracking-widest text-muted">score</Text>
      </View>
    </View>
  )
}
