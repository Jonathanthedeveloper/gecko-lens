import { Avatar } from 'heroui-native'

// GeckoTerminal's image CDN answers Android's default "okhttp/x" agent with 403, so name the app instead.
export const IMAGE_HEADERS = { 'User-Agent': 'GeckoLens/1.0 (Android)' }

const SIZE ={ sm: 'sm', md: 'md', lg: 'lg' } as const

/** Token logo with a two-letter fallback (GeckoTerminal returns "missing.png" when there's no logo). */
export function TokenAvatar({
  uri,
  symbol,
  size = 'md',
}: {
  uri: string | null
  symbol: string
  size?: keyof typeof SIZE
}) {
  const hasImage = !!uri && !uri.includes('missing')
  return (
    <Avatar size={SIZE[size]} color="accent" variant="soft" alt={symbol} className="rounded-full">
      {hasImage ? <Avatar.Image source={{ uri, headers: IMAGE_HEADERS }} /> : null}
      <Avatar.Fallback>{symbol.replace(/^\$/, '').slice(0, 2).toUpperCase()}</Avatar.Fallback>
    </Avatar>
  )
}
