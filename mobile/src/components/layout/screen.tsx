import type { PropsWithChildren, ReactNode } from 'react'
import { RefreshControl, ScrollView, View } from 'react-native'
import { SafeAreaView } from '@/components/layout/safe-area-view'
import { cn } from '@/lib/utils'

type ScreenProps = PropsWithChildren<{
  scroll?: boolean
  edges?: ('top' | 'bottom')[]
  header?: ReactNode
  footer?: ReactNode
  className?: string
  refreshing?: boolean
  onRefresh?: () => void
  /** Called when the user scrolls within ~one screen of the bottom (for loading more). */
  onEndReached?: () => void
}>

/** Page shell: safe area, themed background, optional sticky header/footer and pull-to-refresh. */
export function Screen({
  children,
  scroll = true,
  edges,
  header,
  footer,
  className,
  refreshing,
  onRefresh,
  onEndReached,
}: ScreenProps) {
  return (
    <SafeAreaView edges={edges ?? ['top']} className="flex-1 bg-background">
      {header}
      {scroll ? (
        <ScrollView
          className="flex-1"
          contentContainerClassName={cn('gap-5 px-5 pb-12 pt-2', className)}
          keyboardShouldPersistTaps="handled"
          scrollEventThrottle={100}
          onScroll={
            onEndReached
              ? ({ nativeEvent: { layoutMeasurement, contentOffset, contentSize } }) => {
                  if (layoutMeasurement.height + contentOffset.y >= contentSize.height - layoutMeasurement.height)
                    onEndReached()
                }
              : undefined
          }
          showsVerticalScrollIndicator={false}
          refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined}
        >
          {children}
        </ScrollView>
      ) : (
        <View className={cn('flex-1 gap-5 px-5 pt-2', className)}>{children}</View>
      )}
      {footer}
    </SafeAreaView>
  )
}
