import { ListGroup } from 'heroui-native'
import { Text, View } from 'react-native'
import { TokenAvatar } from '@/components/ui/token-avatar'
import { VerdictChip } from '@/features/token/components/verdict-chip'
import { age, usd } from '@/lib/format'
import type { RadarItem } from '../types'

export function RadarRow({ item, onPress }: { item: RadarItem; onPress: () => void }) {
  return (
    <ListGroup.Item onPress={onPress}>
      <ListGroup.ItemPrefix>
        <TokenAvatar uri={item.imageUrl} symbol={item.symbol} />
      </ListGroup.ItemPrefix>
      <ListGroup.ItemContent className="gap-1">
        <View className="flex-row items-center gap-2">
          <ListGroup.ItemTitle numberOfLines={1} className="shrink">
            {item.symbol}
          </ListGroup.ItemTitle>
          <VerdictChip verdict={item.verdict} score={item.score} />
        </View>
        {item.topFlag ? (
          <ListGroup.ItemDescription numberOfLines={1}>{item.topFlag}</ListGroup.ItemDescription>
        ) : null}
      </ListGroup.ItemContent>
      <View className="items-end">
        <Text className="text-[15px] font-semibold text-foreground">{age(item.ageMinutes / 60)}</Text>
        <Text className="text-xs text-muted">{usd(item.liquidityUsd)} liq</Text>
      </View>
    </ListGroup.Item>
  )
}
