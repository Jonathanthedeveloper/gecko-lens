import { useUniwind } from 'uniwind'
import { THEME } from '@/lib/theme'

export function useIsDark() {
  return useUniwind().theme === 'dark'
}

export function useAppTheme() {
  return THEME[useIsDark() ? 'dark' : 'light']
}
