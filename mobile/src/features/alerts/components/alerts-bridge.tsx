import { useAlertsTaskSync, useNotificationRouting } from '../hooks'

/** Mounted once under the navigator: routes notification taps and keeps the background task registered. */
export function AlertsBridge() {
  useNotificationRouting()
  useAlertsTaskSync()
  return null
}
