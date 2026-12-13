import Svg, { Defs, LinearGradient, Polygon, Stop } from 'react-native-svg'

/** The Solana mark (three slanted bars), drawn here so SOL needs no network image. */
export function SolanaMark({ size = 20 }: { size?: number }) {
  return (
    <Svg width={size} height={(size * 32) / 40} viewBox="0 0 40 32">
      <Defs>
        <LinearGradient id="sol" x1="0" y1="1" x2="1" y2="0">
          <Stop offset="0" stopColor="#9945FF" />
          <Stop offset="1" stopColor="#14F195" />
        </LinearGradient>
      </Defs>
      <Polygon points="7,0 40,0 33,7 0,7" fill="url(#sol)" />
      <Polygon points="0,12.5 33,12.5 40,19.5 7,19.5" fill="url(#sol)" />
      <Polygon points="7,25 40,25 33,32 0,32" fill="url(#sol)" />
    </Svg>
  )
}
