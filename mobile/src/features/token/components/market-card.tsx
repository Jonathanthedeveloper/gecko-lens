import { Card } from 'heroui-native'
import { Text, View } from 'react-native'
import { Sparkline } from '@/components/ui/sparkline'
import { age, pct, usd } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { ScanResult } from '../types'

export function MarketCard({ data }: { data: ScanResult }) {
  const up = data.change24hPct != null ? data.change24hPct >= 0 : undefined
  const stats: [string, string][] = [
    ['Liquidity', usd(data.liquidityUsd)],
    ['FDV', usd(data.fdvUsd)],
    ['Volume 24h', usd(data.volume24hUsd)],
    ['Holders', data.holderCount?.toLocaleString('en-US') ?? '—'],
    ['Pool age', age(data.poolAgeHours)],
    ['Market cap', usd(data.marketCapUsd)],
  ]
  return (
    <Card className="gap-4">
      <View className="flex-row items-end justify-between">
        <View>
          <Text className="text-xs text-muted">Price</Text>
          <Text className="font-display text-[26px] text-foreground">{usd(data.priceUsd)}</Text>
        </View>
        <View className={cn('rounded-full px-2.5 py-1', up === false ? 'bg-danger/10' : 'bg-success/10')}>
          <Text className={cn('text-sm font-semibold', up === false ? 'text-danger' : 'text-success')}>
            {pct(data.change24hPct)} 24h
          </Text>
        </View>
      </View>
      <Sparkline points={data.chart} up={up} height={110} />
      <View className="flex-row flex-wrap">
        {stats.map(([k, v]) => (
          <View key={k} className="w-1/3 py-2">
            <Text className="text-[11px] uppercase tracking-wider text-muted">{k}</Text>
            <Text className="mt-0.5 text-[15px] font-semibold text-foreground">{v}</Text>
          </View>
        ))}
      </View>
      {data.topPool ? (
        <Text className="text-xs text-muted">
          Top pool {data.topPool.name} on {data.topPool.dex}
        </Text>
      ) : null}
    </Card>
  )
}
