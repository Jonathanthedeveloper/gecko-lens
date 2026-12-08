import { Ionicons } from '@expo/vector-icons'
import { useThemeColor, useToast } from 'heroui-native'
import { useMemo } from 'react'

type Variant = 'default' | 'accent' | 'success' | 'warning' | 'danger'
type Options = {
  variant?: Variant
  label: string
  description?: string
  actionLabel?: string
  onActionPress?: (helpers: { hide: () => void }) => void
  duration?: number
}

const ICON: Record<Variant, keyof typeof Ionicons.glyphMap> = {
  default: 'information-circle',
  accent: 'sparkles',
  success: 'checkmark-circle',
  warning: 'alert-circle',
  danger: 'close-circle',
}

/** HeroUI toast with the status icon that matches its variant. Same `show` shape as `useToast().toast`. */
export function useNotify() {
  const { toast } = useToast()
  const [foreground, accent, success, warning, danger] = useThemeColor([
    'foreground',
    'accent',
    'success',
    'warning',
    'danger',
  ])
  return useMemo(() => {
    const color: Record<Variant, string> = { default: foreground, accent, success, warning, danger }
    return {
      show: ({ variant = 'default', onActionPress, ...rest }: Options) =>
        toast.show({
          variant,
          icon: <Ionicons name={ICON[variant]} size={22} color={color[variant]} />,
          ...(onActionPress ? { onActionPress: ({ hide }: { hide: () => void }) => onActionPress({ hide }) } : {}),
          ...rest,
        }),
      hide: toast.hide,
    }
  }, [toast, foreground, accent, success, warning, danger])
}
