import { Ionicons } from '@expo/vector-icons'
import { Skeleton, Surface, useThemeColor } from 'heroui-native'
import { Text, View } from 'react-native'
import { cn } from '@/lib/utils'

type Summary = { impactPct: number; outTokens: number | null; route: string; slippagePct: number }

const NUMBERS = { fontVariant: ['tabular-nums' as const] }

/** The round arrow that joins the "You pay" and "You receive" cards, overlapping both like a swap screen. */
export function SwapArrow() {
  const [muted, background] = useThemeColor(['muted', 'background'])
  return (
    <View className="items-center" style={{ marginVertical: -14, zIndex: 1 }} pointerEvents="none">
      <View
        className="items-center justify-center rounded-full bg-surface-secondary"
        style={{ width: 40, height: 40, borderWidth: 4, borderColor: background }}
      >
        <Ionicons name="arrow-down" size={18} color={muted} />
      </View>
    </View>
  )
}

/** "You receive" card, the same shape as the pay card so the two read as one swap. Fixed height. */
export function ReceiveCard({
  symbol,
  loading,
  error,
  outTokens,
}: {
  symbol: string
  loading: boolean
  error?: string
  outTokens: number | null
}) {
  const danger = useThemeColor('danger')
  return (
    <Surface variant="secondary" className="gap-1 rounded-3xl" style={{ padding: 16, marginTop: 4 }}>
      <Text className="text-xs font-semibold uppercase tracking-[1.5px] text-muted">You receive about</Text>
      <View className="flex-row items-center gap-3" style={{ height: 52 }}>
        <View className="min-w-0 flex-1 justify-center">
          {loading ? (
            <Skeleton className="h-8 w-2/3 rounded-lg" />
          ) : error ? (
            <View className="flex-row items-center gap-2">
              <Ionicons name="cloud-offline-outline" size={18} color={danger} />
              <Text className="flex-1 text-[13px] leading-4.5 text-danger" numberOfLines={2}>
                {error}
              </Text>
            </View>
          ) : (
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              className={cn('font-display', outTokens != null ? 'text-foreground' : 'text-muted')}
              style={[NUMBERS, { fontSize: 34, lineHeight: 44 }]}
            >
              {outTokens != null
                ? outTokens.toLocaleString('en-US', { maximumFractionDigits: outTokens < 1 ? 6 : 2 })
                : '0'}
            </Text>
          )}
        </View>
        <View className="shrink-0 rounded-full bg-surface" style={{ paddingVertical: 10, paddingHorizontal: 16 }}>
          <Text numberOfLines={1} className="font-display-semibold text-base text-foreground">
            {symbol}
          </Text>
        </View>
      </View>
    </Surface>
  )
}

/** Route details as quiet rows under the cards. Always three rows, so nothing shifts when a quote lands. */
export function QuoteDetails({ loading, summary }: { loading: boolean; summary: Summary | null }) {
  const ready = !!summary && !loading
  return (
    <View style={{ paddingHorizontal: 4, gap: 12 }}>
      <Row
        k="Price impact"
        v={ready ? `${summary.impactPct.toFixed(2)}%` : null}
        warn={ready && summary.impactPct > 3}
      />
      <Row k="Price protection" v={ready ? `${summary.slippagePct.toFixed(1)}%` : null} />
      <Row k="Best price via" v={ready ? summary.route || null : null} />
    </View>
  )
}

function Row({ k, v, warn }: { k: string; v: string | null; warn?: boolean }) {
  return (
    <View className="h-5 flex-row items-center justify-between gap-4">
      <Text className="text-[13px] text-muted">{k}</Text>
      <Text
        numberOfLines={1}
        className={cn(
          'flex-shrink text-right text-[13px] font-semibold',
          warn ? 'text-danger' : v ? 'text-foreground' : 'text-muted',
        )}
        style={NUMBERS}
      >
        {v ?? '—'}
      </Text>
    </View>
  )
}
