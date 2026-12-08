import { Avatar } from 'heroui-native'

const SIZE = { sm: 'sm', md: 'md', lg: 'lg' } as const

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
      {hasImage ? <Avatar.Image source={{ uri }} /> : null}
      <Avatar.Fallback>{symbol.replace(/^\$/, '').slice(0, 2).toUpperCase()}</Avatar.Fallback>
    </Avatar>
  )
}
