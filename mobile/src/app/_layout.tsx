import '@/global.css'
import 'react-native-reanimated'

import { Stack } from 'expo-router'
import { ShareIntentProvider } from 'expo-share-intent'
import { StatusBar } from 'expo-status-bar'
import { HeroUINativeProvider } from 'heroui-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { AppProviders } from '@/components/providers/app-providers'
import { ShareIntentHandler } from '@/features/scan/components/share-intent-handler'

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <HeroUINativeProvider>
        <ShareIntentProvider>
          <AppProviders>
            <ShareIntentHandler />
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="intake" options={{ presentation: 'modal' }} />
              <Stack.Screen name="token/[mint]" />
              <Stack.Screen name="buy/[mint]" options={{ presentation: 'modal' }} />
            </Stack>
            <StatusBar style="auto" />
          </AppProviders>
        </ShareIntentProvider>
      </HeroUINativeProvider>
    </GestureHandlerRootView>
  )
}
