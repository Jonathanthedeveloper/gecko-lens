import Svg, { Circle, Defs, Line, Path, RadialGradient, Rect, Stop } from 'react-native-svg'
import { BRAND } from '@/lib/theme'

/** Gecko Lens mark: a magnifying lens whose glass is a gecko's eye. Source: assets/brand/mark.svg. */
export function BrandMark({ size = 40, tile = false }: { size?: number; tile?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox={tile ? '-132 -132 1288 1288' : '120 120 800 800'}>
      <Defs>
        <RadialGradient id="iris" cx="0.42" cy="0.38" r="0.75">
          <Stop offset="0" stopColor="#FBE38A" />
          <Stop offset="0.45" stopColor="#E9C24A" />
          <Stop offset="1" stopColor="#9BD63A" />
        </RadialGradient>
      </Defs>
      {tile ? <Rect x={-132} y={-132} width={1288} height={1288} rx={282} fill={BRAND.ink} /> : null}
      <Line x1={685} y1={685} x2={841} y2={841} stroke={BRAND.lime} strokeWidth={104} strokeLinecap="round" />
      <Circle cx={463} cy={463} r={290} fill={BRAND.ink} stroke={BRAND.lime} strokeWidth={64} />
      <Circle cx={463} cy={463} r={222} fill="url(#iris)" />
      <Path d="M463 257 C 523 365, 523 561, 463 669 C 403 561, 403 365, 463 257 Z" fill={BRAND.ink} />
      <Circle cx={547} cy={367} r={30} fill="#FFFFFF" opacity={0.92} />
    </Svg>
  )
}
