import { Image } from 'expo-image'
import { Text, View } from 'react-native'

export function TokenAvatar({ uri, symbol, size = 40 }: { uri: string | null; symbol: string; size?: number }) {
  if (uri && !uri.includes('missing')) {
    return <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2 }} contentFit="cover" transition={150} />
  }
  return (
    <View className="items-center justify-center rounded-full bg-default" style={{ width: size, height: size }}>
      <Text className="font-bold text-default-foreground" style={{ fontSize: size * 0.36 }}>
        {symbol.replace(/^\$/, '').slice(0, 2).toUpperCase()}
      </Text>
    </View>
  )
}
