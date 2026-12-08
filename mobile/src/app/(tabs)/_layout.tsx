import { Ionicons } from '@expo/vector-icons'
import { Redirect, Tabs } from 'expo-router'
import { useThemeColor } from 'heroui-native'
import { usePreferencesStore } from '@/stores/preferences'

type IconName = keyof typeof Ionicons.glyphMap

function icon(active: IconName, inactive: IconName) {
  const TabIcon = ({ color, focused }: { color: unknown; focused: boolean }) => (
    <Ionicons name={focused ? active : inactive} color={color as string} size={24} />
  )
  return TabIcon
}

export default function TabsLayout() {
  const hasOnboarded = usePreferencesStore((s) => s.hasOnboarded)
  const [accent, muted, background, border] = useThemeColor(['accent', 'muted', 'background', 'border'])
  if (!hasOnboarded) return <Redirect href="/onboarding" />
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: accent as string,
        tabBarInactiveTintColor: muted as string,
        tabBarStyle: { backgroundColor: background as string, borderTopColor: border as string, paddingTop: 4 },
        tabBarLabelStyle: { fontFamily: 'SpaceGrotesk_600SemiBold', fontSize: 11 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Scan', tabBarIcon: icon('scan', 'scan-outline') }} />
      <Tabs.Screen name="radar" options={{ title: 'Radar', tabBarIcon: icon('radio', 'radio-outline') }} />
      <Tabs.Screen name="watchlist" options={{ title: 'Watchlist', tabBarIcon: icon('star', 'star-outline') }} />
      <Tabs.Screen name="profile" options={{ title: 'Wallet', tabBarIcon: icon('wallet', 'wallet-outline') }} />
    </Tabs>
  )
}
