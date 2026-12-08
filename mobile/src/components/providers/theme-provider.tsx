import { ThemeProvider as NavigationThemeProvider } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import * as SystemUI from 'expo-system-ui'
import { type PropsWithChildren, useEffect } from 'react'
import { Uniwind } from 'uniwind'
import { useIsDark } from '@/hooks/theme'
import { NAV_THEME, THEME } from '@/lib/theme'
import { usePreferencesStore } from '@/stores/preferences'

// MMKV hydrates synchronously, so apply the saved appearance before the first frame (no light→dark flash).
Uniwind.setTheme(usePreferencesStore.getState().appearance)

export function ThemeProvider({ children }: PropsWithChildren) {
  const appearance = usePreferencesStore((s) => s.appearance)
  const dark = useIsDark()

  useEffect(() => {
    Uniwind.setTheme(appearance)
  }, [appearance])

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(THEME[dark ? 'dark' : 'light'].background).catch(() => {})
  }, [dark])

  return (
    <NavigationThemeProvider value={NAV_THEME[dark ? 'dark' : 'light']}>
      {children}
      <StatusBar style={dark ? 'light' : 'dark'} />
    </NavigationThemeProvider>
  )
}
