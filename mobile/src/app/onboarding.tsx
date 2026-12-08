import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { Button, useThemeColor } from 'heroui-native'
import { useRef, useState } from 'react'
import { ScrollView, type ScrollViewInstance, Text, useWindowDimensions, View } from 'react-native'
import { SafeAreaView } from '@/components/layout/safe-area-view'
import { BrandMark } from '@/components/ui/brand-mark'
import { cn } from '@/lib/utils'
import { usePreferencesStore } from '@/stores/preferences'

const PAGES: { icon?: keyof typeof Ionicons.glyphMap; title: string; body: string }[] = [
  {
    title: 'Spot the rug before you ape',
    body: 'Gecko Lens reads CoinGecko on-chain data and gives any Solana token a plain verdict: Avoid, Caution or Looks OK.',
  },
  {
    icon: 'share-social',
    title: 'Share straight from the chat',
    body: 'Long-press a call in Telegram or X, tap Share → Gecko Lens. Screenshots work too: we read the address on-device.',
  },
  {
    icon: 'flash',
    title: 'Buy in one tap if it checks out',
    body: 'Best price via Jupiter, signed by your own wallet with Mobile Wallet Adapter. Seeker owners unlock extra perks.',
  },
]

export default function OnboardingScreen() {
  const router = useRouter()
  const { width } = useWindowDimensions()
  const scroller = useRef<ScrollViewInstance>(null)
  const [page, setPage] = useState(0)
  const [accent, accentForeground] = useThemeColor(['accent', 'accent-foreground'])
  const last = page === PAGES.length - 1

  const finish = () => {
    usePreferencesStore.getState().setHasOnboarded(true)
    router.replace('/')
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="h-14 flex-row items-center justify-end px-5">
        {!last ? (
          <Text className="text-sm font-semibold text-muted" onPress={finish} accessibilityRole="button">
            Skip
          </Text>
        ) : null}
      </View>
      <View className="flex-1">
        <ScrollView
          ref={scroller}
          style={{ flex: 1 }}
          contentContainerStyle={{ flexGrow: 1 }}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
        >
          {PAGES.map((p, i) => (
            <View key={p.title} style={{ width }} className="items-center justify-center gap-8 px-8">
              {i === 0 ? (
                <BrandMark size={160} tile />
              ) : (
                <View className="h-40 w-40 items-center justify-center rounded-[48px] bg-accent/15">
                  <Ionicons name={p.icon!} size={72} color={accent} />
                </View>
              )}
              <View className="gap-3">
                <Text className="text-center font-display text-[30px] leading-9 text-foreground">{p.title}</Text>
                <Text className="text-center text-base leading-6 text-muted">{p.body}</Text>
              </View>
            </View>
          ))}
        </ScrollView>
      </View>
      <View className="gap-6 px-6 pb-6">
        <View className="flex-row justify-center gap-2">
          {PAGES.map((p, i) => (
            <View
              key={p.title}
              className={cn('h-2 rounded-full', i === page ? 'w-6 bg-accent' : 'w-2 bg-surface-tertiary')}
            />
          ))}
        </View>
        <Button
          size="lg"
          onPress={() => (last ? finish() : scroller.current?.scrollTo({ x: width * (page + 1), animated: true }))}
        >
          <Button.Label>{last ? 'Get started' : 'Next'}</Button.Label>
          <Ionicons name={last ? 'checkmark' : 'arrow-forward'} size={18} color={accentForeground} />
        </Button>
      </View>
    </SafeAreaView>
  )
}
