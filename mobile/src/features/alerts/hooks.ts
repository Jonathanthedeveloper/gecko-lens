import * as Notifications from 'expo-notifications'
import { type Href, useRouter } from 'expo-router'
import { useEffect } from 'react'
import { useAlertsStore } from '@/stores/alerts'
import { syncAlertsTask } from './task'

/** Opens the token screen when the user taps an alert (cold start or running). */
export function useNotificationRouting() {
  const router = useRouter()
  useEffect(() => {
    const open = (n: Notifications.Notification) => {
      const url = n.request.content.data?.url
      if (typeof url === 'string' && url.startsWith('/token/')) router.push(url as Href)
    }
    const last = Notifications.getLastNotificationResponse()
    if (last) open(last.notification)
    const sub = Notifications.addNotificationResponseReceivedListener((r) => open(r.notification))
    return () => sub.remove()
  }, [router])
}

/** Keeps the OS background task registration in step with the saved setting. */
export function useAlertsTaskSync() {
  const enabled = useAlertsStore((s) => s.enabled)
  useEffect(() => {
    syncAlertsTask(enabled).catch(() => {})
  }, [enabled])
}
