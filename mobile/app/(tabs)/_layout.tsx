import { Ionicons } from '@expo/vector-icons'
import { Tabs } from 'expo-router'
import { useThemeColor } from 'heroui-native'

export default function TabsLayout() {
  const [accent, muted, surface, border] = useThemeColor(['accent', 'muted', 'surface', 'border'])
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: accent,
        tabBarInactiveTintColor: muted,
        tabBarStyle: { backgroundColor: surface, borderTopColor: border },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Scan', tabBarIcon: ({ color, size }) => <Ionicons name="scan" color={color as string} size={size} /> }} />
      <Tabs.Screen name="watchlist" options={{ title: 'Watchlist', tabBarIcon: ({ color, size }) => <Ionicons name="star" color={color as string} size={size} /> }} />
      <Tabs.Screen name="profile" options={{ title: 'Wallet', tabBarIcon: ({ color, size }) => <Ionicons name="wallet" color={color as string} size={size} /> }} />
    </Tabs>
  )
}
