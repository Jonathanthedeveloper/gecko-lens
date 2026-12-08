import { useLocalSearchParams, useRouter } from 'expo-router'
import { Alert, Button, Card, Spinner } from 'heroui-native'
import { useEffect } from 'react'
import { Text, View } from 'react-native'
import { PageHeader } from '@/components/layout/page-header'
import { Screen } from '@/components/layout/screen'
import { EmptyState } from '@/components/ui/empty-state'
import { CandidateList } from '@/features/scan/components/candidate-list'
import { useIntake } from '@/features/scan/hooks'

export default function IntakeScreen() {
  const router = useRouter()
  const { text, image } = useLocalSearchParams<{ text?: string; image?: string }>()
  const { data, error, isLoading, refetch } = useIntake(text, image)
  const single = data?.candidates.length === 1

  // Exactly one match: go straight to the verdict.
  useEffect(() => {
    if (single) router.replace(`/token/${data.candidates[0].mint}`)
  }, [single, data, router])

  const title =
    isLoading || single
      ? image
        ? 'Reading screenshot'
        : 'Finding the token'
      : data?.candidates.length
        ? 'Which token?'
        : 'Gecko Lens'

  return (
    <Screen edges={['top', 'bottom']} header={<PageHeader back="close" title={title} />}>
      {isLoading || single ? (
        <View className="items-center gap-4 py-20">
          <Spinner size="lg" />
          <Text className="text-center text-sm text-muted">
            {image ? 'Reading the text in your screenshot on-device…' : 'Looking for a Solana contract address…'}
          </Text>
        </View>
      ) : error ? (
        <>
          <Alert status="danger">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Title>Something went wrong</Alert.Title>
              <Alert.Description>{(error as Error).message}</Alert.Description>
            </Alert.Content>
          </Alert>
          <Button variant="secondary" onPress={() => refetch()}>
            <Button.Label>Try again</Button.Label>
          </Button>
        </>
      ) : !data?.candidates.length ? (
        <>
          <EmptyState
            icon="search"
            title="No token found"
            description="Share the message that contains the contract address, a pump.fun / DexScreener / GeckoTerminal link, or a $TICKER."
          />
          {data?.sourceText ? (
            <Card className="gap-1">
              <Text className="text-xs font-semibold uppercase tracking-wider text-muted">
                {data.usedOcr ? 'Text we read' : 'What we got'}
              </Text>
              <Text className="text-xs leading-5 text-foreground" numberOfLines={10}>
                {data.sourceText}
              </Text>
            </Card>
          ) : null}
          <Button variant="secondary" onPress={() => router.back()}>
            <Button.Label>Back</Button.Label>
          </Button>
        </>
      ) : (
        <>
          <Text className="text-sm text-muted">
            We found {data.candidates.length} tokens. Pick the one you meant — the most liquid is first.
          </Text>
          <CandidateList candidates={data.candidates} />
        </>
      )}
    </Screen>
  )
}
