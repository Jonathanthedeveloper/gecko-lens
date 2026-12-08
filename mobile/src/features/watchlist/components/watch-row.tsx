import { ListGroup } from 'heroui-native'
import { Text, View } from 'react-native'
import { TokenAvatar } from '@/components/ui/token-avatar'
import { VerdictChip } from '@/features/token/components/verdict-chip'
import { pct, usd } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { SavedToken } from '../types'

type Props = {
  token: SavedToken
  price?: { priceUsd: number | null; change24hPct: number | null }
  onPress: () => void
  onLongPress?: () => void
}

export function WatchRow({ token, price, onPress, onLongPress }: Props) {
  const down = (price?.change24hPct ?? 0) < 0
  return (
    <ListGroup.Item onPress={onPress} onLongPress={onLongPress}>
      <ListGroup.ItemPrefix>
        <TokenAvatar uri={token.imageUrl} symbol={token.symbol} />
      </ListGroup.ItemPrefix>
      <ListGroup.ItemContent className="gap-1">
        <ListGroup.ItemTitle>{token.symbol}</ListGroup.ItemTitle>
        <View className="flex-row">
          <VerdictChip verdict={token.verdict} score={token.score} />
        </View>
      </ListGroup.ItemContent>
      <View className="items-end">
        <Text className="text-[15px] font-semibold text-foreground">{usd(price?.priceUsd)}</Text>
        <Text className={cn('text-sm font-medium', down ? 'text-danger' : 'text-success')}>
          {pct(price?.change24hPct)}
        </Text>
      </View>
    </ListGroup.Item>
  )
}
