import { Ionicons } from '@expo/vector-icons'
import * as Clipboard from 'expo-clipboard'
import * as ImagePicker from 'expo-image-picker'
import { useRouter } from 'expo-router'
import { Button, Card, Input, useThemeColor } from 'heroui-native'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { Attribution } from '@/components/ui/attribution'
import { Screen } from '@/components/layout/screen'
import { TokenAvatar } from '@/components/ui/token-avatar'
import { VerdictBadge } from '@/features/token/components/verdict-badge'
import { useRecentsStore } from '@/stores/recents'

export default function ScanScreen() {
  const router = useRouter()
  const [text, setText] = useState('')
  const recent = useRecentsStore((s) => s.tokens)
  const accent = useThemeColor('accent')

  const go = (params: { text?: string; image?: string }) => router.push({ pathname: '/intake', params })

  async function pasteAndScan() {
    const clip = await Clipboard.getStringAsync()
    if (clip.trim()) go({ text: clip })
  }

  async function pickScreenshot() {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 })
    if (!res.canceled && res.assets[0]) go({ image: res.assets[0].uri })
  }

  return (
    <Screen>
      <View className="pt-4">
        <Text className="text-3xl font-black text-foreground">Gecko Lens</Text>
        <Text className="mt-1 text-base text-muted">Is that token a rug? Find out before you ape.</Text>
      </View>

      <Card>
        <Card.Body className="gap-3">
          <View className="flex-row items-center gap-3">
            <Ionicons name="share-social" size={28} color={accent} />
            <Text className="flex-1 text-sm text-foreground">
              Fastest way: in Telegram, X or your gallery tap <Text className="font-bold">Share → Gecko Lens</Text>.
            </Text>
          </View>
          <Input
            placeholder="Paste a token address, link or $TICKER"
            value={text}
            onChangeText={setText}
            autoCapitalize="none"
            autoCorrect={false}
            onSubmitEditing={() => text.trim() && go({ text })}
            returnKeyType="search"
          />
          <Button isDisabled={!text.trim()} onPress={() => go({ text })}>
            <Button.Label>Check token</Button.Label>
          </Button>
          <View className="flex-row gap-2">
            <Button variant="secondary" className="flex-1" onPress={pasteAndScan}>
              <Ionicons name="clipboard-outline" size={18} color={accent} />
              <Button.Label>Paste</Button.Label>
            </Button>
            <Button variant="secondary" className="flex-1" onPress={pickScreenshot}>
              <Ionicons name="image-outline" size={18} color={accent} />
              <Button.Label>Screenshot</Button.Label>
            </Button>
          </View>
        </Card.Body>
      </Card>

      {recent?.length ? (
        <View className="gap-2">
          <Text className="text-sm font-semibold uppercase tracking-wider text-muted">Recent checks</Text>
          {recent.map((t) => (
            <Pressable
              key={t.mint}
              onPress={() => router.push(`/token/${t.mint}`)}
              className="flex-row items-center gap-3 rounded-2xl bg-surface px-3 py-3"
            >
              <TokenAvatar uri={t.imageUrl} symbol={t.symbol} size={36} />
              <View className="flex-1">
                <Text className="font-semibold text-foreground">{t.symbol}</Text>
                <Text className="text-xs text-muted" numberOfLines={1}>
                  {t.name}
                </Text>
              </View>
              <VerdictBadge verdict={t.verdict} size="sm" />
            </Pressable>
          ))}
        </View>
      ) : null}

      <Attribution />
    </Screen>
  )
}
