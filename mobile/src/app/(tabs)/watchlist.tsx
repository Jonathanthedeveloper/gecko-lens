import { useRouter } from 'expo-router'
import { Button, Chip, Dialog, ListGroup, Separator } from 'heroui-native'
import { useState } from 'react'
import { ListItemMotion } from '@/components/ui/motion'
import { Text, View } from 'react-native'
import { PageHeader } from '@/components/layout/page-header'
import { Screen } from '@/components/layout/screen'
import { Attribution } from '@/components/ui/attribution'
import { EmptyState } from '@/components/ui/empty-state'
import { useWatchSlots } from '@/features/seeker/hooks'
import { WatchRow } from '@/features/watchlist/components/watch-row'
import { useWatchlist, useWatchPrices } from '@/features/watchlist/hooks'
import type { SavedToken } from '@/features/watchlist/types'
import { useWatchlistStore } from '@/stores/watchlist'

export default function WatchlistScreen() {
  const router = useRouter()
  const list = useWatchlist()
  const remove = useWatchlistStore((s) => s.remove)
  const { data: prices, refetch, isRefetching } = useWatchPrices(list.map((t) => t.mint))
  const slots = useWatchSlots()
  const [pending, setPending] = useState<SavedToken | null>(null)

  return (
    <Screen
      refreshing={isRefetching}
      onRefresh={list.length ? refetch : undefined}
      header={
        <PageHeader
          large
          title="Watchlist"
          subtitle="Prices refresh every 30 seconds"
          right={
            <Chip variant="soft" color="accent">
              <Chip.Label>
                {list.length}/{slots === Infinity ? '∞' : slots}
              </Chip.Label>
            </Chip>
          }
        />
      }
    >
      {!list.length ? (
        <EmptyState
          icon="star-outline"
          title="Nothing watched yet"
          description="Tap the star on any verdict to keep an eye on it. Long-press a row to remove it."
          action={
            <Button variant="secondary" onPress={() => router.navigate('/')}>
              <Button.Label>Check a token</Button.Label>
            </Button>
          }
        />
      ) : (
        <ListGroup>
          {list.map((t, i) => (
            <ListItemMotion key={t.mint}>
              {i ? <Separator className="mx-4" /> : null}
              <WatchRow
                token={t}
                price={prices?.[t.mint]}
                onPress={() => router.push(`/token/${t.mint}`)}
                onLongPress={() => setPending(t)}
              />
            </ListItemMotion>
          ))}
        </ListGroup>
      )}

      {slots !== Infinity ? (
        <View className="items-center gap-1 px-4">
          <Text className="text-center text-xs text-muted">
            Seeker Genesis holders get unlimited slots. Holding SKR unlocks 25.
          </Text>
          <Text className="text-xs font-semibold text-link" onPress={() => router.navigate('/profile')}>
            Check my perks
          </Text>
        </View>
      ) : null}
      <Attribution />

      <Dialog isOpen={!!pending} onOpenChange={(open) => !open && setPending(null)}>
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content>
            <Dialog.Title>Remove {pending?.symbol}?</Dialog.Title>
            <Dialog.Description>It will no longer appear in your watchlist.</Dialog.Description>
            <View className="mt-4 flex-row justify-end gap-2">
              <Button variant="ghost" onPress={() => setPending(null)}>
                <Button.Label>Cancel</Button.Label>
              </Button>
              <Button
                variant="danger"
                onPress={() => {
                  if (pending) remove(pending.mint)
                  setPending(null)
                }}
              >
                <Button.Label>Remove</Button.Label>
              </Button>
            </View>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </Screen>
  )
}
