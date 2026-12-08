import type { ReactNode } from 'react'
import type { StyleProp, ViewStyle } from 'react-native'
import Animated, { Easing, FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated'

// One calm curve for the whole app: short, ease-out, no overshoot.
const EASE = Easing.out(Easing.cubic)

/** Fades in on mount. Stagger siblings with `index`. Respects the system reduce-motion setting. */
export function Reveal({
  children,
  index = 0,
  delay = 0,
  style,
}: {
  children: ReactNode
  index?: number
  delay?: number
  style?: StyleProp<ViewStyle>
}) {
  return (
    <Animated.View
      style={style}
      entering={FadeIn.delay(delay + index * 40)
        .duration(220)
        .easing(EASE)}
    >
      {children}
    </Animated.View>
  )
}

/** List item that fades in and out, and eases into place when its neighbours change. */
export function ListItemMotion({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <Animated.View
      style={style}
      entering={FadeIn.duration(180).easing(EASE)}
      exiting={FadeOut.duration(150)}
      layout={LinearTransition.duration(200).easing(EASE)}
    >
      {children}
    </Animated.View>
  )
}
