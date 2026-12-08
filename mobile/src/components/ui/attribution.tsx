import { Linking, Pressable, Text, View } from 'react-native'
import { COINGECKO_API_URL, GECKOTERMINAL_URL } from '@/lib/config'
import { cn } from '@/lib/utils'

/** Required by the CoinGecko attribution guide wherever their data is shown. */
export function Attribution({ className }: { className?: string }) {
  return (
    <View className={cn('flex-row flex-wrap items-center justify-center gap-x-1 py-2', className)}>
      <Text className="text-xs text-muted">On-chain data by</Text>
      <Pressable accessibilityRole="link" onPress={() => Linking.openURL(GECKOTERMINAL_URL)} hitSlop={8}>
        <Text className="text-xs font-semibold text-link">GeckoTerminal</Text>
      </Pressable>
      <Text className="text-xs text-muted">·</Text>
      <Pressable accessibilityRole="link" onPress={() => Linking.openURL(COINGECKO_API_URL)} hitSlop={8}>
        <Text className="text-xs font-semibold text-link">Powered by CoinGecko API</Text>
      </Pressable>
    </View>
  )
}
