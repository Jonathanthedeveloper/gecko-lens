import type { ReactNode } from 'react'
import { Text, View } from 'react-native'

export function SectionTitle({ children, right }: { children: string; right?: ReactNode }) {
  return (
    <View className="flex-row items-center justify-between px-1">
      <Text className="text-xs font-semibold uppercase tracking-[1.5px] text-muted">{children}</Text>
      {right}
    </View>
  )
}
