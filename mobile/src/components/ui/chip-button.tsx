import * as Haptics from 'expo-haptics'
import { PressableFeedback } from 'heroui-native'
import type { ReactNode } from 'react'
import { Text } from 'react-native'
import { usePreferencesStore } from '@/stores/preferences'
import { cn } from '@/lib/utils'

/**
 * A pill you tap to pick an option. Presses in with the shared scale feedback, ticks a haptic when it
 * selects (if haptics are on), and dims when disabled instead of disappearing, so the row never reflows.
 */
export function ChipButton({
  label,
  iconOnly,
  selected,
  disabled,
  onPress,
  leading,
  accessibilityLabel,
}: {
  label: string
  /** Show just `leading` (the label still names it for screen readers). */
  iconOnly?: boolean
  selected?: boolean
  disabled?: boolean
  onPress: () => void
  leading?: ReactNode
  accessibilityLabel?: string
}) {
  return (
    <PressableFeedback
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected: !!selected, disabled: !!disabled }}
      isDisabled={disabled}
      hitSlop={4}
      onPress={() => {
        if (usePreferencesStore.getState().haptics) Haptics.selectionAsync().catch(() => {})
        onPress()
      }}
      className={cn(
        'h-10 flex-row items-center justify-center gap-1.5 rounded-full',
        iconOnly ? 'w-11' : 'px-4',
        selected ? 'bg-accent' : 'bg-surface-secondary',
        disabled && !selected && 'opacity-40',
      )}
    >
      {leading}
      {iconOnly ? null : (
        <Text className={cn('text-sm font-semibold', selected ? 'text-accent-foreground' : 'text-foreground')}>
          {label}
        </Text>
      )}
    </PressableFeedback>
  )
}
