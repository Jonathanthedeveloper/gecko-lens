import { useThemeColor } from 'heroui-native'
import { PropsWithChildren } from 'react'
import { ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

export function Screen({ children, scroll = true, edges }: PropsWithChildren<{ scroll?: boolean; edges?: ('top' | 'bottom')[] }>) {
  const background = useThemeColor('background')
  return (
    <SafeAreaView edges={edges ?? ['top']} style={{ flex: 1, backgroundColor: background }}>
      {scroll ? (
        <ScrollView contentContainerClassName="gap-4 px-4 pb-10 pt-2" keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : (
        <View className="flex-1 gap-4 px-4 pt-2">{children}</View>
      )}
    </SafeAreaView>
  )
}
