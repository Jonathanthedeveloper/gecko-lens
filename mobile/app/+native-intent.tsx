import { getShareExtensionKey } from 'expo-share-intent'

// Share intents can arrive as a deep link; send them to the home route and let ShareIntentHandler take over.
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
    if (path.includes(`dataUrl=${getShareExtensionKey()}`)) return '/'
    return path
  } catch {
    return '/'
  }
}
