import { Ionicons } from '@expo/vector-icons'
import * as Sharing from 'expo-sharing'
import { BottomSheet, type BottomSheetRef, Button, Spinner, useThemeColor } from 'heroui-native'
import { type ComponentRef, type RefObject, useRef, useState } from 'react'
import { Share, View } from 'react-native'
import { captureRef } from 'react-native-view-shot'
import { useNotify } from '@/hooks/notify'
import { shareText } from '../hooks'
import type { ScanResult } from '../types'
import { SHARE_CARD_WIDTH, ShareCard } from './share-card'

const PREVIEW_SCALE = 0.78

/** Bottom sheet previewing the verdict card, with image and text share options. Open it with `sheetRef.current.present()`. */
export function ShareSheet({ data, sheetRef }: { data: ScanResult; sheetRef: RefObject<BottomSheetRef | null> }) {
  const card = useRef<ComponentRef<typeof View>>(null)
  const [busy, setBusy] = useState(false)
  const toast = useNotify()
  const accentForeground = useThemeColor('accent-foreground')

  const shareImage = async () => {
    setBusy(true)
    try {
      const uri = await captureRef(card, { format: 'png', quality: 1, result: 'tmpfile', width: 1080, height: 1350 })
      await sheetRef.current?.dismiss()
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: `${data.symbol} on Gecko Lens` })
    } catch (e) {
      toast.show({ variant: 'danger', label: 'Could not share image', description: (e as Error).message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <BottomSheet ref={sheetRef}>
      <BottomSheet.Content>
        <BottomSheet.Header>
          <BottomSheet.Title>Share verdict</BottomSheet.Title>
          <BottomSheet.Description>Post it where the call was made.</BottomSheet.Description>
        </BottomSheet.Header>
        <BottomSheet.Body>
          <View
            className="self-center overflow-hidden rounded-2xl"
            style={{ width: SHARE_CARD_WIDTH * PREVIEW_SCALE, height: 450 * PREVIEW_SCALE }}
          >
            <View style={{ transform: [{ scale: PREVIEW_SCALE }], transformOrigin: 'top left' }}>
              <ShareCard ref={card} data={data} />
            </View>
          </View>
        </BottomSheet.Body>
        <BottomSheet.Footer className="gap-2">
          <Button onPress={shareImage} isDisabled={busy}>
            {busy ? (
              <Spinner size="sm" color={accentForeground} />
            ) : (
              <Ionicons name="image-outline" size={18} color={accentForeground} />
            )}
            <Button.Label>Share image</Button.Label>
          </Button>
          <Button
            variant="secondary"
            onPress={async () => {
              await sheetRef.current?.dismiss()
              Share.share({ message: shareText(data) })
            }}
          >
            <Button.Label>Share as text</Button.Label>
          </Button>
        </BottomSheet.Footer>
      </BottomSheet.Content>
    </BottomSheet>
  )
}
