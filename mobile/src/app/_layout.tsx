import '@/global.css'
import 'react-native-reanimated'

import {
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
  useFonts,
} from '@expo-google-fonts/space-grotesk'
import { Stack } from 'expo-router'
import { ShareIntentProvider } from 'expo-share-intent'
import * as SplashScreen from 'expo-splash-screen'
import { HeroUINativeProvider } from 'heroui-native'
import { useEffect } from 'react'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { AppProviders } from '@/components/providers/app-providers'
import { ThemeProvider } from '@/components/providers/theme-provider'
import { AlertsBridge } from '@/features/alerts/components/alerts-bridge'
import { WidgetBridge } from '@/features/widget/widget-bridge'
import '@/features/alerts/task'
import { ShareIntentHandler } from '@/features/scan/components/share-intent-handler'

SplashScreen.preventAutoHideAsync().catch(() => {})

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ SpaceGrotesk_500Medium, SpaceGrotesk_600SemiBold, SpaceGrotesk_700Bold })
  const ready = fontsLoaded || !!fontError

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {})
  }, [ready])

  if (!ready) return null

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <HeroUINativeProvider
          config={{ toast: { defaultProps: { placement: 'top', isSwipeable: true }, maxToasts: 2 } }}
        >
          <ShareIntentProvider>
            <AppProviders>
              <ShareIntentHandler />
              <AlertsBridge />
              <WidgetBridge />
              <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
                <Stack.Screen name="intake" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
                <Stack.Screen name="token/[mint]" />
                <Stack.Screen name="buy/[mint]" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
                <Stack.Screen name="settings" />
                <Stack.Screen name="wallet-health" />
                <Stack.Screen name="cleanup" />
                <Stack.Screen name="sell/[mint]" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
              </Stack>
            </AppProviders>
          </ShareIntentProvider>
        </HeroUINativeProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  )
}
