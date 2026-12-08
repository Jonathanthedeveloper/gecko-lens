import { DarkTheme, DefaultTheme, type Theme } from 'expo-router'

/** Brand colours for places that can't read CSS variables (navigation chrome, system bars, SVG). Mirror global.css. */
export const BRAND = {
  ink: '#0C1410',
  lime: '#B4F03C',
  leaf: '#3D8B1F',
  gold: '#F2C14E',
} as const

export const THEME = {
  light: {
    background: '#F5F5F6',
    surface: '#FFFFFF',
    foreground: '#111113',
    border: '#E3E3E7',
    accent: '#3D8B1F',
    danger: '#E0434B',
  },
  dark: {
    background: '#0A0A0B',
    surface: '#141416',
    foreground: '#F2F2F3',
    border: '#232327',
    accent: '#B4F03C',
    danger: '#FF6369',
  },
} as const

export const NAV_THEME: Record<'light' | 'dark', Theme> = {
  light: {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      background: THEME.light.background,
      card: THEME.light.surface,
      text: THEME.light.foreground,
      border: THEME.light.border,
      primary: THEME.light.accent,
      notification: THEME.light.danger,
    },
  },
  dark: {
    ...DarkTheme,
    colors: {
      ...DarkTheme.colors,
      background: THEME.dark.background,
      card: THEME.dark.surface,
      text: THEME.dark.foreground,
      border: THEME.dark.border,
      primary: THEME.dark.accent,
      notification: THEME.dark.danger,
    },
  },
}
