import { useQuery } from '@tanstack/react-query'
import * as Clipboard from 'expo-clipboard'
import * as ImagePicker from 'expo-image-picker'
import { useRouter } from 'expo-router'
import { runIntake } from './intake'

export function useIntake(text?: string, image?: string) {
  return useQuery({
    queryKey: ['intake', text, image],
    queryFn: () => runIntake({ text, imageUri: image || null }),
    retry: false,
  })
}

/** The three ways into a scan from inside the app (the fourth is the Android share sheet). */
export function useScanLauncher() {
  const router = useRouter()
  const go = (params: { text?: string; image?: string }) => router.push({ pathname: '/intake', params })
  return {
    fromText: (text: string) => text.trim() && go({ text: text.trim() }),
    fromClipboard: async () => {
      const clip = await Clipboard.getStringAsync()
      if (!clip.trim()) return false
      go({ text: clip })
      return true
    },
    fromScreenshot: async () => {
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 })
      if (!res.canceled && res.assets[0]) go({ image: res.assets[0].uri })
    },
  }
}
