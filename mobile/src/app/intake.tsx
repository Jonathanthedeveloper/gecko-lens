import { useQuery } from '@tanstack/react-query'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Button, Spinner } from 'heroui-native'
import { useEffect } from 'react'
import { Pressable, Text, View } from 'react-native'
import { Screen } from '@/components/layout/screen'
import { TokenAvatar } from '@/components/ui/token-avatar'
import { usd } from '@/lib/format'
import { runIntake } from '@/features/scan/intake'

export default function IntakeScreen() {
  const router = useRouter()
  const { text, image } = useLocalSearchParams<{ text?: string; image?: string }>()
  const { data, error, isLoading, refetch } = useQuery({
    queryKey: ['intake', text, image],
    queryFn: () => runIntake({ text, imageUri: image || null }),
    retry: false,
  })

  // Exactly one match: skip the picker.
  useEffect(() => {
    if (data?.candidates.length === 1) router.replace(`/token/${data.candidates[0].mint}`)
  }, [data, router])

  return (
    <Screen>
      <Text className="pt-4 text-2xl font-bold text-foreground">
        {isLoading ? (image ? 'Reading screenshot…' : 'Finding the token…') : 'Which token?'}
      </Text>

      {isLoading || data?.candidates.length === 1 ? (
        <View className="items-center py-16">
          <Spinner size="lg" />
        </View>
      ) : error ? (
        <View className="gap-3">
          <Text className="text-base text-danger">{(error as Error).message}</Text>
          <Button variant="secondary" onPress={() => refetch()}>
            <Button.Label>Try again</Button.Label>
          </Button>
        </View>
      ) : !data?.candidates.length ? (
        <View className="gap-3">
          <Text className="text-base text-foreground">No Solana token found in what you shared.</Text>
          <Text className="text-sm text-muted">
            Share the message that contains the contract address (CA), a pump.fun / DexScreener / GeckoTerminal link, or a
            $TICKER.
          </Text>
          {data?.sourceText ? (
            <View className="rounded-2xl bg-surface p-3">
              <Text className="mb-1 text-xs font-semibold uppercase text-muted">{data.usedOcr ? 'Text we read' : 'What we got'}</Text>
              <Text className="text-xs text-foreground" numberOfLines={8}>
                {data.sourceText}
              </Text>
            </View>
          ) : null}
          <Button variant="secondary" onPress={() => router.back()}>
            <Button.Label>Back</Button.Label>
          </Button>
        </View>
      ) : (
        <View className="gap-2">
          <Text className="text-sm text-muted">We found several tokens. Pick the one you meant.</Text>
          {data.candidates.map((c) => (
            <Pressable
              key={c.mint}
              onPress={() => router.replace(`/token/${c.mint}`)}
              className="flex-row items-center gap-3 rounded-2xl bg-surface px-3 py-3"
            >
              <TokenAvatar uri={c.imageUrl} symbol={c.symbol} size={40} />
              <View className="flex-1">
                <Text className="font-semibold text-foreground">
                  {c.symbol} <Text className="font-normal text-muted">{c.name}</Text>
                </Text>
                <Text className="text-xs text-muted">
                  {c.mint.slice(0, 6)}…{c.mint.slice(-6)} · liquidity {usd(c.liquidityUsd)}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      )}
    </Screen>
  )
}
