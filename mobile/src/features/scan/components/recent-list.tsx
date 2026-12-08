import { useRouter } from 'expo-router'
import { ListGroup, Separator } from 'heroui-native'
import { ListItemMotion } from '@/components/ui/motion'
import { Text } from 'react-native'
import { SectionTitle } from '@/components/ui/section-title'
import { TokenAvatar } from '@/components/ui/token-avatar'
import { VerdictChip } from '@/features/token/components/verdict-chip'
import { useRecentsStore } from '@/stores/recents'

export function RecentList() {
  const router = useRouter()
  const recent = useRecentsStore((s) => s.tokens)
  const clear = useRecentsStore((s) => s.clear)
  if (!recent.length) return null
  return (
    <>
      <SectionTitle
        right={
          <Text className="text-xs font-semibold text-link" onPress={clear} accessibilityRole="button">
            Clear
          </Text>
        }
      >
        Recent checks
      </SectionTitle>
      <ListGroup>
        {recent.map((t, i) => (
          <ListItemMotion key={t.mint}>
            {i ? <Separator className="mx-4" /> : null}
            <ListGroup.Item onPress={() => router.push(`/token/${t.mint}`)}>
              <ListGroup.ItemPrefix>
                <TokenAvatar uri={t.imageUrl} symbol={t.symbol} size="sm" />
              </ListGroup.ItemPrefix>
              <ListGroup.ItemContent>
                <ListGroup.ItemTitle>{t.symbol}</ListGroup.ItemTitle>
                <ListGroup.ItemDescription numberOfLines={1}>{t.name}</ListGroup.ItemDescription>
              </ListGroup.ItemContent>
              <ListGroup.ItemSuffix>
                <VerdictChip verdict={t.verdict} score={t.score} />
              </ListGroup.ItemSuffix>
            </ListGroup.Item>
          </ListItemMotion>
        ))}
      </ListGroup>
    </>
  )
}
