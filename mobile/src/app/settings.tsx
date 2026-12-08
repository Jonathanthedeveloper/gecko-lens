import { Ionicons } from '@expo/vector-icons'
import Constants from 'expo-constants'
import { useRouter } from 'expo-router'
import {
  Card,
  ListGroup,
  Separator,
  ControlField,
  Description,
  Label,
  Tabs,
  TagGroup,
  useThemeColor,
} from 'heroui-native'
import { useNotify } from '@/hooks/notify'
import type { ReactNode } from 'react'
import { Linking, Text, View } from 'react-native'
import { PageHeader } from '@/components/layout/page-header'
import { Screen } from '@/components/layout/screen'
import { Attribution } from '@/components/ui/attribution'
import { BrandMark } from '@/components/ui/brand-mark'
import { SectionTitle } from '@/components/ui/section-title'
import { pinWidget } from '@/features/widget/refresh'
import { AlertsCard } from '@/features/alerts/components/alerts-card'
import { BUY_AMOUNTS } from '@/features/purchase/components/amount-picker'
import { API_URL, COINGECKO_API_URL, GECKOTERMINAL_URL } from '@/lib/config'
import { type Appearance, usePreferencesStore } from '@/stores/preferences'
import { useRecentsStore } from '@/stores/recents'

const SLIPPAGE = [50, 100, 200, 500]
const LINKS: { icon: keyof typeof Ionicons.glyphMap; title: string; url: string }[] = [
  { icon: 'analytics-outline', title: 'GeckoTerminal', url: GECKOTERMINAL_URL },
  { icon: 'code-slash-outline', title: 'CoinGecko API', url: COINGECKO_API_URL },
  { icon: 'cart-outline', title: 'Purchases by Jupiter', url: 'https://jup.ag' },
  { icon: 'lock-closed-outline', title: 'Privacy policy', url: `${API_URL}/privacy` },
  { icon: 'document-text-outline', title: 'Terms of use', url: `${API_URL}/terms` },
]

export default function SettingsScreen() {
  const router = useRouter()
  const toast = useNotify()
  const muted = useThemeColor('muted')
  const prefs = usePreferencesStore()
  const clearRecents = useRecentsStore((s) => s.clear)

  return (
    <Screen header={<PageHeader back="back" title="Settings" />}>
      <SectionTitle>Appearance</SectionTitle>
      <Tabs value={prefs.appearance} onValueChange={(v) => prefs.setAppearance(v as Appearance)} variant="primary">
        <Tabs.List className="w-full">
          <Tabs.Indicator />
          {(['system', 'light', 'dark'] as const).map((a) => (
            <Tabs.Trigger key={a} value={a} className="flex-1">
              <Tabs.Label className="capitalize">{a}</Tabs.Label>
            </Tabs.Trigger>
          ))}
        </Tabs.List>
      </Tabs>

      <SectionTitle>Alerts</SectionTitle>
      <AlertsCard />

      <SectionTitle>Purchases</SectionTitle>
      <Card className="gap-4">
        <Setting title="Default amount" description="Pre-selected when you buy">
          <ChipRow
            options={BUY_AMOUNTS}
            value={prefs.defaultBuySol}
            format={(v) => `${v} SOL`}
            onChange={prefs.setDefaultBuySol}
          />
        </Setting>
        <Separator />
        <Setting title="Price protection" description="Cancel a purchase if the price moves more than this">
          <ChipRow
            options={SLIPPAGE}
            value={prefs.slippageBps}
            format={(v) => `${v / 100}%`}
            onChange={prefs.setSlippageBps}
          />
        </Setting>
      </Card>

      <SectionTitle>General</SectionTitle>
      <ListGroup>
        <ListGroup.Item
          onPress={async () => {
            if (!(await pinWidget())) {
              toast.show({
                label: 'Add it from your home screen',
                description: 'Long-press the home screen, tap Widgets, then Gecko Lens.',
              })
            }
          }}
        >
          <ListGroup.ItemContent>
            <ListGroup.ItemTitle>Add home-screen widget</ListGroup.ItemTitle>
            <ListGroup.ItemDescription>Your top 3 watched tokens at a glance</ListGroup.ItemDescription>
          </ListGroup.ItemContent>
          <ListGroup.ItemSuffix />
        </ListGroup.Item>
        <Separator className="mx-4" />
        <ControlField isSelected={prefs.haptics} onSelectedChange={prefs.setHaptics} className="px-4 py-3">
          <View className="flex-1">
            <Label>Haptics</Label>
            <Description>Buzz when a verdict arrives</Description>
          </View>
          <ControlField.Indicator />
        </ControlField>
        <Separator className="mx-4" />
        <ControlField
          isSelected={prefs.clipboardDetect}
          onSelectedChange={prefs.setClipboardDetect}
          className="px-4 py-3"
        >
          <View className="flex-1">
            <Label>Detect copied addresses</Label>
            <Description>Offer to check a token address you copied. Read on device only.</Description>
          </View>
          <ControlField.Indicator />
        </ControlField>
        <Separator className="mx-4" />
        <ListGroup.Item
          onPress={() => {
            clearRecents()
            toast.show({ label: 'Recent checks cleared' })
          }}
        >
          <ListGroup.ItemContent>
            <ListGroup.ItemTitle>Clear recent checks</ListGroup.ItemTitle>
          </ListGroup.ItemContent>
          <ListGroup.ItemSuffix />
        </ListGroup.Item>
        <Separator className="mx-4" />
        <ListGroup.Item
          onPress={() => {
            prefs.setHasOnboarded(false)
            router.replace('/onboarding')
          }}
        >
          <ListGroup.ItemContent>
            <ListGroup.ItemTitle>Replay intro</ListGroup.ItemTitle>
          </ListGroup.ItemContent>
          <ListGroup.ItemSuffix />
        </ListGroup.Item>
      </ListGroup>

      <SectionTitle>About</SectionTitle>
      <ListGroup>
        {LINKS.map((l, i) => (
          <View key={l.url}>
            {i ? <Separator className="mx-4" /> : null}
            <ListGroup.Item onPress={() => Linking.openURL(l.url)}>
              <ListGroup.ItemPrefix>
                <Ionicons name={l.icon} size={20} color={muted} />
              </ListGroup.ItemPrefix>
              <ListGroup.ItemContent>
                <ListGroup.ItemTitle>{l.title}</ListGroup.ItemTitle>
              </ListGroup.ItemContent>
              <ListGroup.ItemSuffix />
            </ListGroup.Item>
          </View>
        ))}
      </ListGroup>

      <View className="items-center gap-2 pt-4">
        <BrandMark size={40} />
        <Text className="font-display-semibold text-base text-foreground">Gecko Lens</Text>
        <Text className="text-xs text-muted">
          Version {Constants.expoConfig?.version ?? '1.0.0'} · Not financial advice
        </Text>
      </View>
      <Attribution />
    </Screen>
  )
}

function Setting({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <View className="gap-3">
      <View>
        <Text className="text-[15px] font-semibold text-foreground">{title}</Text>
        <Text className="text-xs text-muted">{description}</Text>
      </View>
      {children}
    </View>
  )
}

function ChipRow({
  options,
  value,
  format,
  onChange,
}: {
  options: number[]
  value: number
  format: (v: number) => string
  onChange: (v: number) => void
}) {
  return (
    <TagGroup
      selectionMode="single"
      selectedKeys={new Set([String(value)])}
      onSelectionChange={(keys) => {
        const key = [...keys][0]
        if (key != null) onChange(Number(key))
      }}
    >
      <TagGroup.List>
        {options.map((o) => (
          <TagGroup.Item key={o} id={String(o)}>
            {format(o)}
          </TagGroup.Item>
        ))}
      </TagGroup.List>
    </TagGroup>
  )
}
