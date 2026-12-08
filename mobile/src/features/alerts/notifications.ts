import * as Notifications from 'expo-notifications'
import { AndroidImportance } from 'expo-notifications'
import { Platform } from 'react-native'
import type { PriceAlert } from './types'

export const ALERTS_CHANNEL = 'price-alerts'

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
})

export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(ALERTS_CHANNEL, {
      name: 'Price & verdict alerts',
      importance: AndroidImportance.HIGH,
      lightColor: '#B4F03C',
    })
  }
  const current = await Notifications.getPermissionsAsync()
  if (current.granted) return true
  const asked = await Notifications.requestPermissionsAsync()
  return asked.granted
}

export async function showAlert(alert: PriceAlert) {
  await Notifications.scheduleNotificationAsync({
    content: { title: alert.title, body: alert.body, data: { url: `/token/${alert.mint}` }, color: '#3D8B1F' },
    trigger: Platform.OS === 'android' ? { channelId: ALERTS_CHANNEL } : null,
  })
}
