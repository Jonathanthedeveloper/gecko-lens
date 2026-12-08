import { Button, ListGroup } from 'heroui-native'
import { Text, View } from 'react-native'
import { TokenAvatar } from '@/components/ui/token-avatar'
import { VerdictChip } from '@/features/token/components/verdict-chip'
import { money, short } from '@/lib/format'
import type { Holding } from '../types'

function amount(n: number) {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)}B`
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}k`
  return n >= 1 ? n.toFixed(2) : n.toPrecision(3)
}

export function HoldingRow({ h, onPress, onSell }: { h: Holding; onPress: () => void; onSell: () => void }) {
  const symbol = h.symbol ?? short(h.mint)
  return (
    <ListGroup.Item onPress={onPress}>
      <ListGroup.ItemPrefix>
        <TokenAvatar uri={h.imageUrl} symbol={symbol} />
      </ListGroup.ItemPrefix>
      <ListGroup.ItemContent className="gap-1">
        <View className="flex-row items-center gap-2">
          <ListGroup.ItemTitle numberOfLines={1} className="shrink">
            {symbol}
          </ListGroup.ItemTitle>
          {h.verdict ? <VerdictChip verdict={h.verdict} score={h.score ?? undefined} /> : null}
        </View>
        <ListGroup.ItemDescription numberOfLines={1}>
          {h.verdict && h.verdict !== 'ok' && h.topFlag ? h.topFlag : `${amount(h.amount)} ${symbol}`}
        </ListGroup.ItemDescription>
      </ListGroup.ItemContent>
      <View className="items-end gap-1">
        <Text className="text-[15px] font-semibold text-foreground">{money(h.valueUsd)}</Text>
        {h.priceUsd != null ? (
          <Button size="sm" variant={h.verdict === 'avoid' ? 'danger-soft' : 'ghost'} onPress={onSell}>
            <Button.Label>Sell</Button.Label>
          </Button>
        ) : null}
      </View>
    </ListGroup.Item>
  )
}
