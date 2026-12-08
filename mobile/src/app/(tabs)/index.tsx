import { useRouter } from 'expo-router'
import { Text, View } from 'react-native'
import { Screen } from '@/components/layout/screen'
import { Attribution } from '@/components/ui/attribution'
import { BrandMark } from '@/components/ui/brand-mark'
import { IconButton } from '@/components/ui/icon-button'
import { Reveal } from '@/components/ui/motion'
import { RecentList } from '@/features/scan/components/recent-list'
import { ScanCard } from '@/features/scan/components/scan-card'
import { ShareTip } from '@/features/scan/components/share-tip'
import { useRecentsStore } from '@/stores/recents'

export default function ScanScreen() {
  const router = useRouter()
  const hasRecents = useRecentsStore((s) => s.tokens.length > 0)

  return (
    <Screen
      header={
        <View className="flex-row items-center gap-3 px-5 pb-1 pt-3">
          <BrandMark size={36} />
          <Text className="flex-1 font-display text-xl text-foreground">Gecko Lens</Text>
          <IconButton
            icon="settings-outline"
            label="Settings"
            variant="soft"
            onPress={() => router.push('/settings')}
          />
        </View>
      }
    >
      <Reveal>
        <View className="gap-1 pt-3">
          <Text className="font-display text-[30px] leading-9 text-foreground">Is it a rug?</Text>
          <Text className="text-base text-muted">Check any Solana token before you ape.</Text>
        </View>
      </Reveal>
      <Reveal index={1}>
        <ScanCard />
      </Reveal>
      {hasRecents ? null : (
        <Reveal index={2}>
          <ShareTip />
        </Reveal>
      )}
      <Reveal index={2} style={{ gap: 12 }}>
        <RecentList />
      </Reveal>
      {hasRecents ? (
        <Reveal index={3}>
          <ShareTip />
        </Reveal>
      ) : null}
      <Attribution />
    </Screen>
  )
}
