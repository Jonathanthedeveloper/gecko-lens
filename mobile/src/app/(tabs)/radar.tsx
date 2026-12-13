import { useRouter } from 'expo-router'
import { Button, ListGroup, Separator, Skeleton, Spinner, useThemeColor } from 'heroui-native'
import { Fragment } from 'react'
import { Text, View } from 'react-native'
import { PageHeader } from '@/components/layout/page-header'
import { Screen } from '@/components/layout/screen'
import { Attribution } from '@/components/ui/attribution'
import { EmptyState } from '@/components/ui/empty-state'
import { SectionTitle } from '@/components/ui/section-title'
import { RadarRow } from '@/features/radar/components/radar-row'
import { useRadar } from '@/features/radar/hooks'
import { useVerdictFilter, VerdictFilter } from '@/features/token/components/verdict-filter'

export default function RadarScreen() {
  const router = useRouter()
  const { items, counts, isLoading, error, refetch, isRefetching, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useRadar()
  const { selected, toggle, clear } = useVerdictFilter()
  const shown = selected.size ? items.filter((item) => selected.has(item.verdict)) : items
  const accent = useThemeColor('accent')
  const loadMore = () => {
    if (hasNextPage && !isFetchingNextPage && !error) fetchNextPage()
  }

  return (
    <Screen
      refreshing={isRefetching}
      onRefresh={refetch}
      onEndReached={loadMore}
      header={<PageHeader large title="New launches" subtitle="Newest Solana pools, checked as they appear" />}
    >
      {items.length ? <VerdictFilter counts={counts} selected={selected} onToggle={toggle} onClear={clear} /> : null}

      {isLoading ? (
        <ListGroup>
          {[0, 1, 2, 3, 4].map((i) => (
            <Fragment key={i}>
              {i ? <Separator className="mx-4" /> : null}
              <View className="flex-row items-center gap-3 px-4 py-3">
                <Skeleton className="size-10 rounded-full" />
                <View className="flex-1 gap-2">
                  <Skeleton className="h-4 w-2/5 rounded-md" />
                  <Skeleton className="h-3 w-3/5 rounded-md" />
                </View>
              </View>
            </Fragment>
          ))}
        </ListGroup>
      ) : error && !items.length ? (
        <EmptyState
          icon="cloud-offline-outline"
          title="Couldn't load launches"
          description={(error as Error).message}
          action={
            <Button variant="secondary" onPress={() => refetch()}>
              <Button.Label>Try again</Button.Label>
            </Button>
          }
        />
      ) : items.length ? (
        shown.length ? (
          <>
            <SectionTitle>{selected.size ? 'Matching launches' : 'Just launched'}</SectionTitle>
            <ListGroup>
              {shown.map((item, i) => (
                <Fragment key={item.mint}>
                  {i ? <Separator className="mx-4" /> : null}
                  <RadarRow item={item} onPress={() => router.push(`/token/${item.mint}`)} />
                </Fragment>
              ))}
            </ListGroup>
            {isFetchingNextPage ? (
              <View className="items-center py-2">
                <Spinner size="sm" color={accent} />
              </View>
            ) : error ? (
              <Button variant="ghost" onPress={() => fetchNextPage()}>
                <Button.Label>Couldn’t load more. Try again</Button.Label>
              </Button>
            ) : hasNextPage ? null : (
              <Text className="px-1 text-center text-xs text-muted">
                That’s every new pool CoinGecko lists right now.
              </Text>
            )}
            {selected.size ? (
              <Text className="px-1 text-center text-xs text-muted">
                Showing {shown.length} of {items.length} launches loaded so far.
              </Text>
            ) : null}
            <Text className="px-1 text-xs leading-4 text-muted">
              Most brand-new tokens fail. A verdict here is a first look at thin data, not a green light.
            </Text>
          </>
        ) : (
          <EmptyState
            icon="funnel-outline"
            title="Nothing matches"
            description="No launches loaded so far match that filter. Pull to refresh or show everything."
            action={
              <Button variant="secondary" onPress={clear}>
                <Button.Label>Show all</Button.Label>
              </Button>
            }
          />
        )
      ) : (
        <EmptyState icon="radio-outline" title="Quiet right now" description="No new pools in the last few minutes." />
      )}
      <Attribution />
    </Screen>
  )
}
