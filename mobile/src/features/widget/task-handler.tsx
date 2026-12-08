'use no memo' // react-native-android-widget renders these outside React; the compiler's hooks break it

import type { WidgetTaskHandlerProps } from 'react-native-android-widget'
import { loadWidgetRows } from './data'
import { WatchlistWidget } from './watchlist-widget'

/** Runs headless when Android asks for the widget (added, periodic update, resize, refresh tap). */
export async function widgetTaskHandler({ widgetAction, clickAction, renderWidget }: WidgetTaskHandlerProps) {
  const isRefresh = widgetAction === 'WIDGET_CLICK' && clickAction === 'REFRESH'
  if (widgetAction === 'WIDGET_DELETED' || (widgetAction === 'WIDGET_CLICK' && !isRefresh)) return
  renderWidget(<WatchlistWidget rows={await loadWidgetRows()} updatedAt={Date.now()} />)
}
