import { Ionicons } from '@expo/vector-icons'
import { PressableFeedback, useThemeColor } from 'heroui-native'
import { Text, View } from 'react-native'
import { usePreferencesStore } from '@/stores/preferences'

/** One dismissible line about the share sheet, the fastest way in. Gone for good once closed. */
export function ShareTip() {
  const [accent, muted] = useThemeColor(['accent', 'muted'])
  const dismissed = usePreferencesStore((s) => s.shareTipDismissed)
  const dismiss = usePreferencesStore((s) => s.setShareTipDismissed)
  if (dismissed) return null
  return (
    <View
      className="flex-row items-center gap-3 rounded-2xl bg-accent/10"
      style={{ paddingVertical: 10, paddingLeft: 16, paddingRight: 4 }}
    >
      <Ionicons name="share-social-outline" size={20} color={accent} />
      <View className="flex-1">
        <Text className="text-[14px] font-semibold text-foreground">Check from any app</Text>
        <Text className="text-[13px] leading-4.5 text-muted">Share a token link → Gecko Lens</Text>
      </View>
      <PressableFeedback
        accessibilityRole="button"
        accessibilityLabel="Dismiss tip"
        onPress={() => dismiss(true)}
        className="size-11 items-center justify-center"
      >
        <Ionicons name="close" size={18} color={muted} />
      </PressableFeedback>
    </View>
  )
}
