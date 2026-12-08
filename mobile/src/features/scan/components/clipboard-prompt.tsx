import * as Clipboard from 'expo-clipboard'
import { Alert, Button } from 'heroui-native'
import { useCallback, useEffect, useState } from 'react'
import { AppState, View } from 'react-native'
import { usePreferencesStore } from '@/stores/preferences'
import { useRecentsStore } from '@/stores/recents'
import { extractCandidates } from '../extract'
import { useScanLauncher } from '../hooks'

const short = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`

/**
 * When the app comes to the front with a Solana address on the clipboard, offers to check it.
 * Each address is offered once; tokens already in recents are skipped.
 */
export function ClipboardPrompt() {
  const enabled = usePreferencesStore((s) => s.clipboardDetect)
  const lastOffered = usePreferencesStore((s) => s.lastClipboardOffer)
  const setLastOffered = usePreferencesStore((s) => s.setLastClipboardOffer)
  const launch = useScanLauncher()
  const [address, setAddress] = useState<string | null>(null)

  const look = useCallback(async () => {
    if (!enabled || !(await Clipboard.hasStringAsync())) return
    const text = (await Clipboard.getStringAsync()).slice(0, 2000)
    const found = extractCandidates(text).addresses[0]
    if (!found || found === usePreferencesStore.getState().lastClipboardOffer) return
    if (useRecentsStore.getState().tokens.some((t) => t.mint === found)) return
    setAddress(found)
  }, [enabled])

  useEffect(() => {
    // Android only lets an app read the clipboard once its window has focus, which lands a moment
    // after the app becomes active; reading straight away silently returns nothing.
    let timer: ReturnType<typeof setTimeout> | undefined
    const soon = () => {
      clearTimeout(timer)
      timer = setTimeout(() => look().catch(() => {}), 600)
    }
    soon()
    const sub = AppState.addEventListener('change', (s) => s === 'active' && soon())
    return () => {
      clearTimeout(timer)
      sub.remove()
    }
  }, [look])

  if (!address || address === lastOffered) return null

  const close = () => {
    setLastOffered(address)
    setAddress(null)
  }

  return (
    <Alert status="accent">
      <Alert.Indicator />
      <Alert.Content className="gap-3">
        <View className="gap-0.5">
          <Alert.Title>Check the address you copied?</Alert.Title>
          <Alert.Description>{short(address)} is on your clipboard.</Alert.Description>
        </View>
        <View className="flex-row gap-2">
          <Button
            size="sm"
            onPress={() => {
              close()
              launch.fromText(address)
            }}
          >
            <Button.Label>Check it</Button.Label>
          </Button>
          <Button size="sm" variant="ghost" onPress={close}>
            <Button.Label>Dismiss</Button.Label>
          </Button>
        </View>
      </Alert.Content>
    </Alert>
  )
}
