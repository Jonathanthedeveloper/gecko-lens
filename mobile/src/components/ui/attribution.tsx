import { Linking, Pressable, Text, View } from 'react-native'
import { COINGECKO_API_URL, GECKOTERMINAL_URL } from '@/lib/config'

/** Required by the CoinGecko attribution guide wherever their data is shown. */
export function Attribution({ className }: { className?: string }) {
  return (
    <View className={`flex-row flex-wrap items-center justify-center gap-x-1 py-3 ${className ?? ''}`}>
      <Text className="text-xs text-muted">On-chain data provided by</Text>
      <Pressable accessibilityRole="link" onPress={() => Linking.openURL(GECKOTERMINAL_URL)} hitSlop={8}>
        <Text className="text-xs font-semibold text-link underline">GeckoTerminal</Text>
      </Pressable>
      <Text className="text-xs text-muted">·</Text>
      <Pressable accessibilityRole="link" onPress={() => Linking.openURL(COINGECKO_API_URL)} hitSlop={8}>
        <Text className="text-xs font-semibold text-link underline">Powered by CoinGecko API</Text>
      </Pressable>
    </View>
  )
}
