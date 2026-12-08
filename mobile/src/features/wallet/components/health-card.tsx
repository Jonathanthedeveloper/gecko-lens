import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { Button, Card, Skeleton, useThemeColor } from 'heroui-native'
import { Text, View } from 'react-native'
import { money as usd } from '@/lib/format'
import { useWalletHealth } from '../hooks'

/** Wallet-tab summary that leads to the full wallet health screen. */
export function HealthCard({ owner }: { owner: string }) {
  const router = useRouter()
  const { data, isLoading, error } = useWalletHealth(owner)
  const accent = useThemeColor('accent')

  const risky = (data?.counts.avoid ?? 0) + (data?.counts.caution ?? 0)
  return (
    <Card className="gap-3">
      <View className="flex-row items-center gap-2">
        <Ionicons name="pulse" size={18} color={accent} />
        <Text className="font-display-semibold text-base text-foreground">Wallet health</Text>
      </View>
      {isLoading ? (
        <View className="gap-2">
          <Skeleton className="h-6 w-1/3 rounded-md" />
          <Skeleton className="h-4 w-2/3 rounded-md" />
        </View>
      ) : error ? (
        <Text className="text-sm text-muted">Couldn't scan this wallet: {(error as Error).message}</Text>
      ) : data ? (
        <View className="gap-1">
          <Text className="font-display text-2xl text-foreground">{usd(data.totalUsd)}</Text>
          <Text className="text-sm leading-5 text-muted">
            {risky
              ? `${risky} risky token${risky > 1 ? 's' : ''} holding ${usd(data.atRiskUsd)}.`
              : data.holdings.length
                ? 'No risky tokens among your biggest holdings.'
                : 'No tokens in this wallet yet.'}
          </Text>
        </View>
      ) : null}
      <Button variant="secondary" onPress={() => router.push('/wallet-health')}>
        <Button.Label>Scan my holdings</Button.Label>
      </Button>
    </Card>
  )
}
