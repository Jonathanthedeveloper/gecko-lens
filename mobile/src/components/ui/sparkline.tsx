import { useThemeColor } from 'heroui-native'
import { useState } from 'react'
import { View } from 'react-native'
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg'

/** Hourly close prices → area sparkline. Green if up over the window, red if down. */
export function Sparkline({
  points,
  height = 120,
  up: upProp,
}: {
  points: [number, number][]
  height?: number
  up?: boolean
}) {
  const [width, setWidth] = useState(0)
  const [success, danger] = useThemeColor(['success', 'danger'])
  if (points.length < 2) return <View style={{ height }} />

  const values = points.map((p) => p[1])
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const up = upProp ?? values[values.length - 1] >= values[0]
  const color = up ? success : danger
  const pad = 4
  const xy = values.map((v, i) => [
    (i / (values.length - 1)) * width,
    pad + (1 - (v - min) / span) * (height - pad * 2),
  ])
  const line = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const area = `${line} L${width},${height} L0,${height} Z`

  return (
    <View
      style={{ height }}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessibilityLabel={`24 hour price chart, ${up ? 'up' : 'down'}`}
    >
      {width > 0 ? (
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={color} stopOpacity={0.25} />
              <Stop offset="1" stopColor={color} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path d={area} fill="url(#fill)" />
          <Path d={line} stroke={color} strokeWidth={2} fill="none" strokeLinejoin="round" />
        </Svg>
      ) : null}
    </View>
  )
}
