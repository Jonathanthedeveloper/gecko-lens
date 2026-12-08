import { Ionicons } from '@expo/vector-icons'
import { useThemeColor } from 'heroui-native'
import type { ReactNode } from 'react'
import { Text, View } from 'react-native'

type EmptyStateProps = {
  icon: keyof typeof Ionicons.glyphMap
  title: string
  description?: string
  action?: ReactNode
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  const accent = useThemeColor('accent')
  return (
    <View className="items-center gap-3 px-6 py-12">
      <View className="h-16 w-16 items-center justify-center rounded-full bg-accent/10">
        <Ionicons name={icon} size={30} color={accent} />
      </View>
      <Text className="text-center font-display-semibold text-lg text-foreground">{title}</Text>
      {description ? <Text className="text-center text-sm leading-5 text-muted">{description}</Text> : null}
      {action ? <View className="mt-2 w-full">{action}</View> : null}
    </View>
  )
}
