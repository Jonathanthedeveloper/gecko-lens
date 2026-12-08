import { useThemeColor } from 'heroui-native'
import { useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedProps,
  useAnimatedReaction,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import Svg, { Circle } from 'react-native-svg'
import type { Tone } from '../verdict'

const AnimatedCircle = Animated.createAnimatedComponent(Circle)

/** 0–100 safety score as a ring gauge that fills and counts up when it appears. */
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
  const [shown, setShown] = useState(0)

  useEffect(() => {
    progress.value = withTiming(value, {
      duration: 700,
      easing: Easing.out(Easing.cubic),
      reduceMotion: ReduceMotion.System,
    })
  }, [value, progress])

  useAnimatedReaction(
    () => Math.round(progress.value),
    (now, prev) => {
      if (now !== prev) scheduleOnRN(setShown, now)
    },
  )

  const arc = useAnimatedProps(() => ({ strokeDasharray: [(c * progress.value) / 100, c] }))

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
          animatedProps={arc}
        />
      </Svg>
      <View className="absolute inset-0 items-center justify-center">
        <Text className="font-display text-[28px] leading-8 text-foreground">{shown}</Text>
        <Text className="text-[10px] uppercase tracking-widest text-muted">score</Text>
      </View>
    </View>
  )
}
