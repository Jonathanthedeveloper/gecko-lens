import { type Href, useRouter } from 'expo-router'
import { Button, Card, ListGroup, Separator, Skeleton } from 'heroui-native'
import { Fragment } from 'react'
import { Text, View } from 'react-native'
import { PageHeader } from '@/components/layout/page-header'
import { Screen } from '@/components/layout/screen'
import { useSeekerWallet } from '@/components/providers/seeker-wallet-provider'
import { Attribution } from '@/components/ui/attribution'
import { EmptyState } from '@/components/ui/empty-state'
import { SectionTitle } from '@/components/ui/section-title'
import { cleanupTotals, formatSol } from '@/features/cleanup/build'
import { useCleanupPlan } from '@/features/cleanup/hooks'
import { useVerdictFilter, VerdictFilter } from '@/features/token/components/verdict-filter'
import { HoldingRow } from '@/features/wallet/components/holding-row'
import { useWalletHealth } from '@/features/wallet/hooks'
import type { Holding } from '@/features/wallet/types'
import { money as usd } from '@/lib/format'

export default function WalletHealthScreen() {
  const router = useRouter()
  const owner = useSeekerWallet().account?.address
  const { data, isLoading, error, refetch, isRefetching } = useWalletHealth(owner)
  const filter = useVerdictFilter()
  const cleanup = useCleanupPlan(owner).data
  const cleanupTotal = cleanup && cleanup.accounts.length ? cleanupTotals(cleanup) : null
  const header = <PageHeader title="Wallet health" subtitle="Every token you hold, checked" back="back" />

  if (!owner) {
    return (
      <Screen header={header}>
        <EmptyState
          icon="wallet-outline"
          title="No wallet connected"
          description="Connect a wallet on the Wallet tab to scan what you hold."
          action={
            <Button variant="secondary" onPress={() => router.navigate('/profile')}>
              <Button.Label>Go to Wallet</Button.Label>
            </Button>
          }
        />
      </Screen>
    )
  }

  const filtered =
    filter.selected.size > 0 ? data?.holdings.filter((h) => h.verdict != null && filter.selected.has(h.verdict)) : null
  const risky = data?.holdings.filter((h) => h.verdict === 'avoid' || h.verdict === 'caution') ?? []
  const others = data?.holdings.filter((h) => !risky.includes(h)) ?? []
  // Unscanned holdings under $0.50 have no name to show; summarise them in one line instead.
  const isDust = (h: Holding) => !h.verdict && (h.valueUsd ?? 0) < 0.5
  const rest = others.filter((h) => !isDust(h))
  const dust = others.filter(isDust)
  const dustUsd = dust.reduce((sum, h) => sum + (h.valueUsd ?? 0), 0)
  const rows = (list: Holding[]) => (
    <ListGroup>
      {list.map((h, i) => (
        <Fragment key={h.mint}>
          {i ? <Separator className="mx-4" /> : null}
          <HoldingRow
            h={h}
            onPress={() => router.push(`/token/${h.mint}`)}
            onSell={() =>
              router.push({ pathname: '/sell/[mint]', params: { mint: h.mint, symbol: h.symbol ?? 'token' } })
            }
          />
        </Fragment>
      ))}
    </ListGroup>
  )

  return (
    <Screen header={header} refreshing={isRefetching} onRefresh={refetch}>
      {isLoading ? (
        <Card className="gap-3">
          <Skeleton className="h-8 w-1/2 rounded-md" />
          <Skeleton className="h-4 w-3/4 rounded-md" />
          <Skeleton className="h-4 w-2/3 rounded-md" />
        </Card>
      ) : error ? (
        <EmptyState
          icon="cloud-offline-outline"
          title="Couldn't scan this wallet"
          description={(error as Error).message}
          action={
            <Button variant="secondary" onPress={() => refetch()}>
              <Button.Label>Try again</Button.Label>
            </Button>
          }
        />
      ) : data ? (
        <>
          <Card className="gap-3">
            <View>
              <Text className="text-xs uppercase tracking-[1.5px] text-muted">Total value</Text>
              <Text className="font-display text-[32px] leading-10 text-foreground">{usd(data.totalUsd)}</Text>
              <Text className="text-sm text-muted">
                {data.sol.amount.toFixed(3)} SOL ({usd(data.sol.valueUsd)}) plus tokens
              </Text>
            </View>
            <VerdictFilter
              counts={data.counts}
              selected={filter.selected}
              onToggle={filter.toggle}
              onClear={filter.clear}
            />
            {data.atRiskUsd > 0 ? (
              <Text className="text-sm leading-5 text-danger">{usd(data.atRiskUsd)} is in tokens with red flags.</Text>
            ) : null}
          </Card>

          {cleanupTotal ? (
            <Button variant="secondary" onPress={() => router.push('/cleanup' as Href)}>
              <Button.Label>
                {`Get back ${formatSol(cleanupTotal.net)} SOL from ${cleanupTotal.accounts} empty account${cleanupTotal.accounts === 1 ? '' : 's'}`}
              </Button.Label>
            </Button>
          ) : null}

          {filtered ? (
            filtered.length ? (
              <>
                <SectionTitle>Matching holdings</SectionTitle>
                {rows(filtered)}
                <Text className="px-1 text-center text-xs text-muted">
                  Showing {filtered.length} of {data.holdings.length} checked holdings.
                </Text>
              </>
            ) : (
              <EmptyState
                icon="funnel-outline"
                title="Nothing matches"
                description="None of your checked holdings match that filter."
                action={
                  <Button variant="secondary" onPress={filter.clear}>
                    <Button.Label>Show all</Button.Label>
                  </Button>
                }
              />
            )
          ) : (
            <>
              {risky.length ? (
                <>
                  <SectionTitle>Needs attention</SectionTitle>
                  {rows(risky)}
                </>
              ) : null}
              {rest.length ? (
                <>
                  <SectionTitle>Other holdings</SectionTitle>
                  {rows(rest)}
                </>
              ) : null}
              {!data.holdings.length ? (
                <EmptyState icon="leaf-outline" title="No tokens yet" description="This wallet only holds SOL." />
              ) : null}
              {dust.length ? (
                <Text className="px-1 text-xs leading-4 text-muted">
                  {dust.length} dust token{dust.length > 1 ? 's' : ''} worth {usd(dustUsd)} in total not shown.
                </Text>
              ) : null}
              {data.unpriced ? (
                <Text className="px-1 text-xs leading-4 text-muted">
                  {data.unpriced} more token{data.unpriced > 1 ? 's have' : ' has'} no market at all. These are often
                  scam airdrops: don’t interact with them.
                </Text>
              ) : null}
            </>
          )}
        </>
      ) : null}
      <Attribution />
    </Screen>
  )
}
