import { Ionicons } from '@expo/vector-icons'
import { PressableFeedback, useThemeColor } from 'heroui-native'
import { cn } from '@/lib/utils'

type IconButtonProps = {
  icon: keyof typeof Ionicons.glyphMap
  label: string
  onPress?: () => void
  isDisabled?: boolean
  tone?: 'default' | 'accent' | 'warning' | 'danger'
  variant?: 'ghost' | 'soft'
  size?: number
}

export function IconButton({
  icon,
  label,
  onPress,
  isDisabled,
  tone = 'default',
  variant = 'ghost',
  size = 22,
}: IconButtonProps) {
  const [foreground, accent, warning, danger] = useThemeColor(['foreground', 'accent', 'warning', 'danger'])
  const color = { default: foreground, accent, warning, danger }[tone]
  return (
    <PressableFeedback
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      isDisabled={isDisabled}
      hitSlop={6}
      className={cn(
        'h-11 w-11 items-center justify-center rounded-full',
        variant === 'soft' && 'bg-surface-secondary',
        isDisabled && 'opacity-40',
      )}
    >
      <Ionicons name={icon} size={size} color={color} />
    </PressableFeedback>
  )
}
