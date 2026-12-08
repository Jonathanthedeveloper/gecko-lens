import { useRouter } from 'expo-router'
import { useShareIntentContext } from 'expo-share-intent'
import { useEffect } from 'react'

/** When another app shares into Gecko Lens, hand the payload to the intake screen. */
export function ShareIntentHandler() {
  const router = useRouter()
  const { hasShareIntent, shareIntent, resetShareIntent } = useShareIntentContext()

  useEffect(() => {
    if (!hasShareIntent) return
    const image = shareIntent.files?.find((f) => f.mimeType?.startsWith('image/'))
    const text = [shareIntent.text, shareIntent.webUrl, shareIntent.meta?.title].filter(Boolean).join('\n')
    router.push({ pathname: '/intake', params: { text, image: image?.path ?? '' } })
    resetShareIntent()
  }, [hasShareIntent, shareIntent, resetShareIntent, router])

  return null
}
