'use no memo' // react-native-android-widget renders these outside React; the compiler's hooks break it

import { Platform } from 'react-native'
import { requestPinWidget, requestWidgetUpdate } from 'react-native-android-widget'
import { loadWidgetRows } from './data'
import { WatchlistWidget, WIDGET_NAME } from './watchlist-widget'

/** Re-renders any Watchlist widgets on the home screen. No-op when none are placed. */
export async function refreshWidget() {
  if (Platform.OS !== 'android') return
  const rows = await loadWidgetRows()
  await requestWidgetUpdate({
    widgetName: WIDGET_NAME,
    renderWidget: () => <WatchlistWidget rows={rows} updatedAt={Date.now()} />,
  }).catch(() => {})
}

/** Asks the launcher to place the widget. Resolves false when the launcher can't pin widgets. */
export async function pinWidget(): Promise<boolean> {
  if (Platform.OS !== 'android') return false
  return requestPinWidget({ widgetName: WIDGET_NAME }).catch(() => false)
}
