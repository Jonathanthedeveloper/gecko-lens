import { Separator, Skeleton, Surface } from 'heroui-native'
import { Text, View } from 'react-native'
import { cn } from '@/lib/utils'

type Props = {
  symbol: string
  loading: boolean
  error?: string
  summary: { impactPct: number; outTokens: number | null; route: string; slippagePct: number } | null
}

export function QuoteSummary({ symbol, loading, error, summary }: Props) {
  return (
    <Surface variant="secondary" className="gap-3 rounded-2xl p-4">
      <View>
        <Text className="text-xs text-muted">You receive about</Text>
        {loading ? (
          <Skeleton className="mt-1 h-8 w-2/3 rounded-md" />
        ) : error ? (
          <Text className="mt-1 text-sm text-danger">{error}</Text>
        ) : (
          <Text className="font-display text-[26px] text-foreground" numberOfLines={1} adjustsFontSizeToFit>
            {summary?.outTokens != null ? summary.outTokens.toLocaleString('en-US', { maximumFractionDigits: 2 }) : '—'}{' '}
            {symbol}
          </Text>
        )}
      </View>
      {summary && !loading && !error ? (
        <>
          <Separator />
          <Row k="Price impact" v={`${summary.impactPct.toFixed(2)}%`} warn={summary.impactPct > 3} />
          <Row k="Price protection" v={`${summary.slippagePct.toFixed(1)}%`} />
          {summary.route ? <Row k="Best price via" v={summary.route} /> : null}
        </>
      ) : null}
    </Surface>
  )
}

function Row({ k, v, warn }: { k: string; v: string; warn?: boolean }) {
  return (
    <View className="flex-row justify-between gap-4">
      <Text className="text-sm text-muted">{k}</Text>
      <Text className={cn('flex-shrink text-right text-sm font-semibold', warn ? 'text-danger' : 'text-foreground')}>
        {v}
      </Text>
    </View>
  )
}
