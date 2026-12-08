import { Ionicons } from '@expo/vector-icons'
import { useThemeColor } from 'heroui-native'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import type { Reason } from '@/features/token/types'

const ICON = { red: 'close-circle', amber: 'alert-circle', green: 'checkmark-circle', unknown: 'help-circle' } as const

export function ReasonRow({ reason }: { reason: Reason }) {
  const [open, setOpen] = useState(false)
  const [danger, warning, success, muted] = useThemeColor(['danger', 'warning', 'success', 'muted'])
  const color = { red: danger, amber: warning, green: success, unknown: muted }[reason.level]
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Shows the detail behind this signal"
      onPress={() => setOpen((o) => !o)}
      className="flex-row gap-3 py-3"
    >
      <Ionicons name={ICON[reason.level]} size={22} color={color} />
      <View className="flex-1">
        <Text className="text-base font-semibold text-foreground">{reason.title}</Text>
        {open ? <Text className="mt-0.5 text-sm text-muted">{reason.detail}</Text> : null}
      </View>
      <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={muted} />
    </Pressable>
  )
}
