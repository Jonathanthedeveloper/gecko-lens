import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import { PressableFeedback, useThemeColor } from 'heroui-native'
import { type ComponentRef, useRef, useState } from 'react'
import { TextInput, View } from 'react-native'
import { ChipButton } from '@/components/ui/chip-button'
import { useNotify } from '@/hooks/notify'
import { usePreferencesStore } from '@/stores/preferences'
import { cn } from '@/lib/utils'
import { useScanLauncher } from '../hooks'

/**
 * The home screen's hero: one big field with the search icon on the left and the go-arrow on the right
 * (dim until there's something to check), and Paste / Screenshot as small chips underneath.
 */
export function ScanCard() {
  const [text, setText] = useState('')
  const [focused, setFocused] = useState(false)
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null)
  const launch = useScanLauncher()
  const toast = useNotify()
  const [muted, accent, accentForeground, foreground] = useThemeColor([
    'muted',
    'accent',
    'accent-foreground',
    'foreground',
  ])
  const ready = text.trim().length > 0

  const submit = () => {
    if (!ready) {
      inputRef.current?.focus()
      return
    }
    if (usePreferencesStore.getState().haptics) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})
    launch.fromText(text)
  }

  return (
    <View className="gap-3">
      <View
        className="h-16 flex-row items-center gap-3 rounded-full bg-surface"
        style={{
          paddingLeft: 20,
          paddingRight: 8,
          borderWidth: 2,
          borderColor: focused ? accent : 'transparent',
        }}
      >
        <Ionicons name="search" size={20} color={muted} />
        <TextInput
          ref={inputRef}
          value={text}
          onChangeText={setText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSubmitEditing={submit}
          placeholder="Contract address or $TICKER"
          placeholderTextColor={muted}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          selectionColor={accent}
          accessibilityLabel="Token contract address, link or ticker"
          numberOfLines={1}
          className="h-full min-w-0 flex-1 p-0 text-base text-foreground"
        />
        {text.length > 0 ? (
          <PressableFeedback
            accessibilityRole="button"
            accessibilityLabel="Clear"
            hitSlop={8}
            onPress={() => setText('')}
            className="size-8 items-center justify-center"
          >
            <Ionicons name="close-circle" size={20} color={muted} />
          </PressableFeedback>
        ) : null}
        <PressableFeedback
          accessibilityRole="button"
          accessibilityLabel="Check token"
          accessibilityState={{ disabled: !ready }}
          onPress={submit}
        >
          <View
            className={cn('items-center justify-center rounded-full', ready ? 'bg-accent' : 'bg-surface-secondary')}
            style={{ width: 44, height: 44 }}
          >
            <Ionicons name="arrow-forward" size={22} color={ready ? accentForeground : muted} />
          </View>
        </PressableFeedback>
      </View>

      <View className="flex-row gap-2">
        <ChipButton
          label="Paste"
          leading={<Ionicons name="clipboard-outline" size={16} color={foreground} />}
          onPress={async () => {
            if (!(await launch.fromClipboard()))
              toast.show({
                variant: 'warning',
                label: 'Clipboard is empty',
                description: 'Copy a contract address or link first.',
              })
          }}
        />
        <ChipButton
          label="Screenshot"
          leading={<Ionicons name="image-outline" size={16} color={foreground} />}
          onPress={launch.fromScreenshot}
        />
      </View>
    </View>
  )
}
