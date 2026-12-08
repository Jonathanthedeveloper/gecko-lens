'use no memo' // react-native-android-widget renders these outside React; the compiler's hooks break it

import { FlexWidget, TextWidget } from 'react-native-android-widget'
import type { HexColor } from 'react-native-android-widget'
import type { Verdict } from '@/features/token/types'

export const WIDGET_NAME = 'Watchlist'

export interface WidgetRow {
  mint: string
  symbol: string
  verdict: Verdict
  priceUsd: number | null
  change24hPct: number | null
}

const C = {
  bg: '#0A0A0B',
  card: '#141416',
  text: '#F2F2F3',
  muted: '#8E8E96',
  lime: '#B4F03C',
} as const satisfies Record<string, HexColor>

const VERDICT_COLOR: Record<Verdict, HexColor> = { avoid: '#FF6369', caution: '#F5B83D', ok: '#3DD68C' }
const LABEL: Record<Verdict, string> = { avoid: 'Avoid', caution: 'Caution', ok: 'Looks OK' }

function price(n: number | null): string {
  if (n == null) return '—'
  if (n >= 1) return `$${n.toLocaleString('en-US', { maximumFractionDigits: 2 })}`
  if (n >= 0.01) return `$${n.toFixed(4)}`
  return `$${n.toPrecision(3)}`
}

function change(n: number | null): { text: string; color: HexColor } {
  if (n == null) return { text: '', color: C.muted }
  return { text: `${n >= 0 ? '+' : ''}${n.toFixed(1)}%`, color: n >= 0 ? VERDICT_COLOR.ok : VERDICT_COLOR.avoid }
}

function Row({ row }: { row: WidgetRow }) {
  const ch = change(row.change24hPct)
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: `geckolens://token/${row.mint}` }}
      accessibilityLabel={`${row.symbol}, ${LABEL[row.verdict]}`}
      style={{
        width: 'match_parent',
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: C.card,
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 8,
        marginTop: 6,
      }}
    >
      <FlexWidget style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: VERDICT_COLOR[row.verdict] }} />
      <FlexWidget style={{ flex: 1, marginLeft: 10 }}>
        <TextWidget
          text={row.symbol.toUpperCase()}
          maxLines={1}
          truncate="END"
          style={{ fontSize: 14, fontWeight: '600', color: C.text }}
        />
        <TextWidget text={LABEL[row.verdict]} style={{ fontSize: 11, color: VERDICT_COLOR[row.verdict] }} />
      </FlexWidget>
      <FlexWidget style={{ alignItems: 'flex-end' }}>
        <TextWidget text={price(row.priceUsd)} style={{ fontSize: 13, fontWeight: '600', color: C.text }} />
        <TextWidget text={ch.text} style={{ fontSize: 11, color: ch.color }} />
      </FlexWidget>
    </FlexWidget>
  )
}

export function WatchlistWidget({ rows, updatedAt }: { rows: WidgetRow[]; updatedAt?: number }) {
  const time = updatedAt
    ? new Date(updatedAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    : null
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{ height: 'match_parent', width: 'match_parent', backgroundColor: C.bg, borderRadius: 20, padding: 12 }}
    >
      <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center' }}>
        <TextWidget text="Gecko Lens" style={{ fontSize: 14, fontWeight: '700', color: C.lime }} />
        <FlexWidget style={{ flex: 1 }} />
        <TextWidget
          text={time ? `↻ ${time}` : '↻'}
          clickAction="REFRESH"
          style={{ fontSize: 11, color: C.muted, paddingHorizontal: 4 }}
        />
      </FlexWidget>
      {rows.length === 0 ? (
        <FlexWidget
          clickAction="OPEN_URI"
          clickActionData={{ uri: 'geckolens://watchlist' }}
          style={{ flex: 1, width: 'match_parent', justifyContent: 'center', alignItems: 'center' }}
        >
          <TextWidget text="Star a token to see it here" style={{ fontSize: 13, color: C.text }} />
          <TextWidget
            text="Scan a post, screenshot or address"
            style={{ fontSize: 11, color: C.muted, marginTop: 2 }}
          />
        </FlexWidget>
      ) : (
        <FlexWidget style={{ flex: 1, width: 'match_parent' }}>
          {rows.map((row) => (
            <Row key={row.mint} row={row} />
          ))}
        </FlexWidget>
      )}
      <TextWidget text="Data: CoinGecko" style={{ fontSize: 9, color: C.muted, marginTop: 4 }} />
    </FlexWidget>
  )
}
