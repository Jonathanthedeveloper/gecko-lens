import { useThemeColor } from 'heroui-native'
import { useEffect } from 'react'
import { Text, View } from 'react-native'
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated'
import Svg, { Circle } from 'react-native-svg'
import type { Tone } from '../verdict'

const AnimatedCircle = Animated.createAnimatedComponent(Circle)
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1)

/** 0–100 safety score as a ring gauge. The arc fills when a verdict first appears (Reanimated respects reduce-motion). */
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
  const progress = useSharedValue(0)
  useEffect(() => {
    progress.value = withTiming(value / 100, { duration: 900, easing: EASE_OUT })
  }, [value, progress])
  const arcProps = useAnimatedProps(() => ({ strokeDasharray: [c * progress.value, c] }))
  return (
    <View style={{ width: size, height: size }} accessibilityLabel={`Safety score ${value} out of 100`}>
      <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          animatedProps={arcProps}
        />
      </Svg>
      <View className="absolute inset-0 items-center justify-center">
        <Text className="font-display text-[28px] leading-8 text-foreground">{value}</Text>
        <Text className="text-[10px] uppercase tracking-widest text-muted">score</Text>
      </View>
    </View>
  )
}
