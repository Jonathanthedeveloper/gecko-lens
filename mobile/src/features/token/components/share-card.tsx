import { Image } from 'expo-image'
import { type ComponentRef, forwardRef } from 'react'
import { Text, View } from 'react-native'
import Svg, { Circle } from 'react-native-svg'
import { BrandMark } from '@/components/ui/brand-mark'
import { IMAGE_HEADERS } from '@/components/ui/token-avatar'
import { pct, usd } from '@/lib/format'
import type { ScanResult } from '../types'
import { VERDICT } from '../verdict'

// Fixed brand palette: the card looks the same whatever theme the sharer uses.
const C = {
  bg: '#0A0A0B',
  card: '#141416',
  line: '#232327',
  text: '#F2F2F3',
  muted: '#8E8E96',
  lime: '#B4F03C',
  tone: { danger: '#FF6369', warning: '#F5B83D', success: '#3DD68C', default: '#8E8E96' },
  dot: { red: '#FF6369', amber: '#F5B83D', green: '#3DD68C', unknown: '#8E8E96' },
}

export const SHARE_CARD_WIDTH = 360

/** A 4:5 image of the verdict, made to be posted to X or Telegram. */
export const ShareCard = forwardRef<ComponentRef<typeof View>, { data: ScanResult }>(function ShareCard({ data }, ref) {
  const v = VERDICT[data.verdict]
  const color = C.tone[v.tone]
  const reasons = [...data.reasons].sort((a, b) => rank(a.level) - rank(b.level)).slice(0, 4)
  const size = 96
  const stroke = 9
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r

  return (
    <View
      ref={ref}
      collapsable={false}
      style={{ width: SHARE_CARD_WIDTH, height: 450, backgroundColor: C.bg, padding: 22, borderRadius: 0 }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <BrandMark size={22} />
        <Text style={{ fontFamily: 'SpaceGrotesk_700Bold', fontSize: 15, color: C.lime }}>Gecko Lens</Text>
        <View style={{ flex: 1 }} />
        <Text style={{ fontSize: 11, color: C.muted }}>Rug check</Text>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 18 }}>
        {data.imageUrl ? (
          <Image source={{ uri: data.imageUrl, headers: IMAGE_HEADERS }} style={{ width: 44, height: 44, borderRadius: 22 }} />
        ) : (
          <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.line }} />
        )}
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={{ fontFamily: 'SpaceGrotesk_700Bold', fontSize: 22, color: C.text }}>
            ${data.symbol.replace(/^\$/, '').toUpperCase()}
          </Text>
          <Text numberOfLines={1} style={{ fontSize: 12, color: C.muted }}>
            {data.name} · {usd(data.priceUsd)} · {pct(data.change24hPct)}
          </Text>
        </View>
      </View>

      <View
        style={{
          marginTop: 16,
          backgroundColor: C.card,
          borderRadius: 20,
          borderWidth: 1,
          borderColor: color + '55',
          padding: 16,
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 10, letterSpacing: 1.5, color, fontWeight: '700' }}>VERDICT</Text>
          <Text style={{ fontFamily: 'SpaceGrotesk_700Bold', fontSize: 34, lineHeight: 40, color }}>{v.label}</Text>
          <Text style={{ fontSize: 12, color: C.text, marginTop: 2 }}>{v.headline}</Text>
        </View>
        <View style={{ width: size, height: size }}>
          <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
            <Circle cx={size / 2} cy={size / 2} r={r} stroke={C.line} strokeWidth={stroke} fill="none" />
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              stroke={color}
              strokeWidth={stroke}
              fill="none"
              strokeLinecap="round"
              strokeDasharray={`${(circ * data.score) / 100} ${circ}`}
            />
          </Svg>
          <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: 'SpaceGrotesk_700Bold', fontSize: 28, color: C.text }}>{data.score}</Text>
            <Text style={{ fontSize: 9, letterSpacing: 1.5, color: C.muted }}>SCORE</Text>
          </View>
        </View>
      </View>

      <View style={{ marginTop: 14, gap: 8, flex: 1 }}>
        {reasons.map((reason) => (
          <View key={reason.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.dot[reason.level] }} />
            <Text numberOfLines={1} style={{ flex: 1, fontSize: 13, color: C.text }}>
              {reason.title}
            </Text>
          </View>
        ))}
      </View>

      <View style={{ borderTopWidth: 1, borderTopColor: C.line, paddingTop: 10, flexDirection: 'row' }}>
        <Text style={{ flex: 1, fontSize: 10, color: C.muted }}>Data: GeckoTerminal · CoinGecko API</Text>
        <Text style={{ fontSize: 10, color: C.muted }}>Not financial advice</Text>
      </View>
    </View>
  )
})

function rank(level: ScanResult['reasons'][number]['level']) {
  return { red: 0, amber: 1, green: 2, unknown: 3 }[level]
}
