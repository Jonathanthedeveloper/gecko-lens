import { Spinner } from 'heroui-native'
import { useEffect, useState } from 'react'
import { Text, View } from 'react-native'

const STEPS = [
  'Finding the main pool',
  'Checking liquidity',
  'Reading mint and freeze authority',
  'Looking at top holders',
  'Scanning recent trades',
  'Weighing it all up',
]

/** Shown while a scan runs: names the check in progress. */
export function Scanning() {
  const [step, setStep] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 900)
    return () => clearInterval(t)
  }, [])
  return (
    <View className="flex-row items-center gap-3 py-2" accessibilityLiveRegion="polite">
      <Spinner size="sm" />
      <Text className="text-sm text-muted">{STEPS[step]}…</Text>
    </View>
  )
}
