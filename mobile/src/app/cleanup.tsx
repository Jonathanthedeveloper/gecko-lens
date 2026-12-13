import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { Alert, Button, Card, Skeleton, Spinner, useThemeColor } from 'heroui-native'
import { Linking, Text, View } from 'react-native'
import { PageHeader } from '@/components/layout/page-header'
import { Screen } from '@/components/layout/screen'
import { useSeekerWallet } from '@/components/providers/seeker-wallet-provider'
import { EmptyState } from '@/components/ui/empty-state'
import { cleanupTotals, formatSol } from '@/features/cleanup/build'
import { useCleanup, useCleanupPlan } from '@/features/cleanup/hooks'

export default function CleanupScreen() {
  const router = useRouter()
  const wallet = useSeekerWallet()
  const owner = wallet.account?.address
  const { data: plan, isLoading, error, refetch } = useCleanupPlan(owner)
  const { phase, run, busy } = useCleanup(plan)
  const accentForeground = useThemeColor('accent-foreground')
  const header = <PageHeader back="back" title="Wallet cleanup" subtitle="Get back the SOL locked in empty token accounts" />

  if (!owner) {
    return (
      <Screen header={header}>
        <EmptyState
          icon="wallet-outline"
          title="Connect your wallet"
          description="Gecko Lens looks for empty token accounts in the wallet you connect."
          action={
            <Button onPress={() => wallet.connect().catch(() => {})}>
              <Button.Label>Connect wallet</Button.Label>
            </Button>
          }
        />
      </Screen>
    )
  }

  if (phase.kind === 'done') {
    return (
      <Screen header={header}>
        <EmptyState
          icon="checkmark-done"
          title={`${phase.closed} account${phase.closed === 1 ? '' : 's'} closed`}
          description="The SOL is back in your wallet. It can take a few seconds to show."
          action={
            <View className="gap-2">
              <Button onPress={() => router.back()}>
                <Button.Label>Done</Button.Label>
              </Button>
              <Button
                variant="secondary"
                onPress={() => Linking.openURL(`https://solscan.io/tx/${phase.signatures[phase.signatures.length - 1]}`)}
              >
                <Button.Label>View on Solscan</Button.Label>
              </Button>
            </View>
          }
        />
      </Screen>
    )
  }

  const totals = plan ? cleanupTotals(plan) : null
  const label =
    phase.kind === 'signing'
      ? `Approve in your wallet (${phase.done + 1} of ${phase.total})…`
      : totals
        ? `Get back ${formatSol(totals.net)} SOL`
        : 'Get back SOL'

  return (
    <Screen
      header={header}
      footer={
        totals && totals.accounts > 0 ? (
          <View className="gap-2 border-t border-border bg-background px-5 pb-6 pt-3">
            <Button size="lg" isDisabled={busy} onPress={run}>
              {busy ? <Spinner size="sm" color={accentForeground} /> : <Ionicons name="sparkles" size={18} color={accentForeground} />}
              <Button.Label>{label}</Button.Label>
            </Button>
            <Text className="text-center text-[11px] leading-4 text-muted">
              Your wallet shows every transaction before you approve it. Closing an empty account never touches tokens.
            </Text>
          </View>
        ) : undefined
      }
    >
      {isLoading ? (
        <Skeleton className="h-40 w-full rounded-2xl" />
      ) : error ? (
        <EmptyState
          icon="cloud-offline-outline"
          title="Couldn’t check your wallet"
          description={(error as Error).message}
          action={
            <Button variant="secondary" onPress={() => refetch()}>
              <Button.Label>Try again</Button.Label>
            </Button>
          }
        />
      ) : plan && totals ? (
        totals.accounts === 0 ? (
          <EmptyState
            icon="sparkles-outline"
            title="Nothing to clean up"
            description="Every token account in this wallet still holds tokens. Nothing to close right now."
          />
        ) : (
          <>
            <Card className="gap-3">
              <Text className="text-xs text-muted">You can get back</Text>
              <Text className="font-display text-[34px] leading-10 text-foreground">{formatSol(totals.net)} SOL</Text>
              <Text className="text-sm leading-5 text-muted">
                {totals.accounts} empty token account{totals.accounts === 1 ? '' : 's'} are holding{' '}
                {formatSol(totals.reclaim)} SOL as rent. Closing them returns it to you.
              </Text>
              {totals.fee > 0n ? (
                <View className="gap-1 border-t border-border pt-3">
                  <Row k="Rent returned" v={`${formatSol(totals.reclaim)} SOL`} />
                  <Row k={`Gecko Lens fee (${(plan.fee!.bps / 100).toFixed(0)}%)`} v={`−${formatSol(totals.fee)} SOL`} />
                  <Row k="You get" v={`${formatSol(totals.net)} SOL`} strong />
                </View>
              ) : (
                <Text className="text-sm font-semibold text-accent">No fee.</Text>
              )}
              {totals.transactions > 1 ? (
                <Text className="text-xs leading-4 text-muted">
                  Done in {totals.transactions} steps, each approved in your wallet.
                </Text>
              ) : null}
            </Card>

            {phase.kind === 'error' ? (
              <Alert status="danger">
                <Alert.Indicator />
                <Alert.Content>
                  <Alert.Title>
                    {phase.closed ? `Stopped after ${phase.closed} account${phase.closed === 1 ? '' : 's'}` : 'Cleanup didn’t go through'}
                  </Alert.Title>
                  <Alert.Description>
                    {phase.message}
                    {phase.closed ? ' The ones already closed are done; tap the button to continue with the rest.' : ''}
                  </Alert.Description>
                </Alert.Content>
              </Alert>
            ) : null}
          </>
        )
      ) : null}
    </Screen>
  )
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <View className="flex-row justify-between gap-4">
      <Text className={strong ? 'text-sm font-semibold text-foreground' : 'text-sm text-muted'}>{k}</Text>
      <Text className={strong ? 'text-sm font-semibold text-foreground' : 'text-sm text-foreground'}>{v}</Text>
    </View>
  )
}
