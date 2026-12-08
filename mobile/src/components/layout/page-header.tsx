import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import type { ReactNode } from 'react'
import { Text, View } from 'react-native'
import { IconButton } from '@/components/ui/icon-button'

type PageHeaderProps = {
  title?: string
  subtitle?: string
  /** Shows a back (or close, for modals) button on the left. */
  back?: 'back' | 'close'
  right?: ReactNode
  large?: boolean
}

export function PageHeader({ title, subtitle, back, right, large }: PageHeaderProps) {
  const router = useRouter()
  if (large) {
    return (
      <View className="flex-row items-end justify-between gap-3 px-5 pb-2 pt-4">
        <View className="flex-1">
          {title ? <Text className="font-display text-[32px] leading-10 text-foreground">{title}</Text> : null}
          {subtitle ? <Text className="mt-0.5 text-sm text-muted">{subtitle}</Text> : null}
        </View>
        {right ? <View className="flex-row items-center gap-2">{right}</View> : null}
      </View>
    )
  }
  return (
    <View className="h-14 flex-row items-center gap-2 px-3">
      {back ? (
        <IconButton
          icon={back === 'close' ? 'close' : 'chevron-back'}
          label={back === 'close' ? 'Close' : 'Back'}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        />
      ) : (
        <View className="w-2" />
      )}
      <View className="flex-1">
        {title ? (
          <Text className="font-display-semibold text-lg text-foreground" numberOfLines={1}>
            {title}
          </Text>
        ) : null}
        {subtitle ? (
          <Text className="text-xs text-muted" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ? <View className="flex-row items-center gap-1">{right}</View> : null}
    </View>
  )
}

export type IoniconName = keyof typeof Ionicons.glyphMap
