import { Ionicons } from '@expo/vector-icons'
import { Surface, useThemeColor } from 'heroui-native'
import { Text, View } from 'react-native'

const STEPS: { icon: keyof typeof Ionicons.glyphMap; text: string }[] = [
  { icon: 'chatbubbles-outline', text: 'See a call in Telegram or X' },
  { icon: 'share-social-outline', text: 'Tap Share → Gecko Lens' },
  { icon: 'shield-checkmark-outline', text: 'Get the verdict in seconds' },
]

/** The share sheet is the fastest path; explain it once on the home screen. */
export function ShareTip() {
  const accent = useThemeColor('accent')
  return (
    <Surface variant="secondary" className="gap-3 rounded-3xl p-4">
      <Text className="text-xs font-semibold uppercase tracking-[1.5px] text-muted">Fastest way</Text>
      <View className="flex-row justify-between gap-2">
        {STEPS.map((s, i) => (
          <View key={s.text} className="flex-1 items-center gap-2">
            <View className="h-11 w-11 items-center justify-center rounded-full bg-accent/15">
              <Ionicons name={s.icon} size={20} color={accent} />
            </View>
            <Text className="text-center text-xs leading-4 text-foreground">
              <Text className="font-semibold">{i + 1}. </Text>
              {s.text}
            </Text>
          </View>
        ))}
      </View>
    </Surface>
  )
}
