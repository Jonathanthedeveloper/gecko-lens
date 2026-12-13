import { getShareExtensionKey } from 'expo-share-intent'
import { tokenRouteFromLink } from '@/lib/links'

// Share intents can arrive as a deep link; send them to the home route and let ShareIntentHandler take over.
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
    if (path.includes(`dataUrl=${getShareExtensionKey()}`)) return '/'
    // A tapped Gecko Lens verdict link (https://<worker>/t/<mint>) opens that token.
    return tokenRouteFromLink(path) ?? path
  } catch {
    return '/'
  }
}
