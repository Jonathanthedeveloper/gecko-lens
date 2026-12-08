import { useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated'
import { useThemeColor } from 'heroui-native'
import { BrandMark } from '@/components/ui/brand-mark'

const STEPS = [
  'Finding the main pool…',
  'Checking liquidity…',
  'Reading mint & freeze authority…',
  'Looking at top holders…',
  'Scanning recent trades…',
  'Weighing it all up…',
]

/** Shown while a scan runs: the lens sweeps back and forth and the current check is named. */
export function Scanning() {
  const accent = useThemeColor('accent')
  const sweep = useSharedValue(0)
  const pulse = useSharedValue(1)
  const [step, setStep] = useState(0)

  useEffect(() => {
    const ease = Easing.inOut(Easing.sin)
    sweep.value = withRepeat(
      withSequence(withTiming(1, { duration: 1400, easing: ease }), withTiming(-1, { duration: 1400, easing: ease })),
      -1,
      true,
      undefined,
      ReduceMotion.System,
    )
    pulse.value = withRepeat(
      withTiming(1.12, { duration: 1400, easing: ease }),
      -1,
      true,
      undefined,
      ReduceMotion.System,
    )
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 900)
    return () => clearInterval(t)
  }, [sweep, pulse])

  const lens = useAnimatedStyle(() => ({
    transform: [{ translateX: sweep.value * 12 }, { rotate: `${sweep.value * 3}deg` }],
  }))
  const halo = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }], opacity: (1.12 - pulse.value) * 2.5 }))

  return (
    <View className="items-center gap-5 py-10" accessibilityLiveRegion="polite" accessibilityLabel="Checking token">
      <View className="h-28 w-40 items-center justify-center">
        <Animated.View
          style={[
            { position: 'absolute', width: 96, height: 96, borderRadius: 48, backgroundColor: accent, opacity: 0.2 },
            halo,
          ]}
        />
        <Animated.View style={lens}>
          <BrandMark size={72} />
        </Animated.View>
      </View>
      <View className="h-6 items-center">
        <Animated.Text
          key={step}
          entering={FadeIn.duration(180)}
          exiting={FadeOut.duration(150)}
          className="font-display-medium text-base text-foreground"
        >
          {STEPS[step]}
        </Animated.Text>
      </View>
      <View className="flex-row gap-1.5">
        {STEPS.map((_, i) => (
          <View
            key={i}
            className={i <= step ? 'h-1.5 w-6 rounded-full bg-accent' : 'h-1.5 w-6 rounded-full bg-default'}
          />
        ))}
      </View>
      <Text className="text-center text-xs text-muted">On-chain data from GeckoTerminal · CoinGecko API</Text>
    </View>
  )
}
