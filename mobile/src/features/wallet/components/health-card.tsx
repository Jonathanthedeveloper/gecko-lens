import { Ionicons } from '@expo/vector-icons'
import { useRouter, type Href } from 'expo-router'
import { PressableFeedback, Separator, Skeleton, Surface, useThemeColor } from 'heroui-native'
import type { ReactNode } from 'react'
import { Text, View } from 'react-native'
import { cleanupTotals, formatSol } from '@/features/cleanup/build'
import { useCleanupPlan } from '@/features/cleanup/hooks'
import { money as usd } from '@/lib/format'
import { useWalletHealth } from '../hooks'

/** Wallet-tab shortcuts: scan holdings, and (when there is rent to get back) clean up empty accounts. */
export function HealthCard({ owner }: { owner: string }) {
  const router = useRouter()
  const { data, isLoading, error } = useWalletHealth(owner)
  const cleanup = useCleanupPlan(owner).data
  const reclaim = cleanup && cleanup.accounts.length ? cleanupTotals(cleanup) : null
  const [danger, warning, success] = useThemeColor(['danger', 'warning', 'success'])

  const risky = (data?.counts.avoid ?? 0) + (data?.counts.caution ?? 0)
  const healthLine = isLoading
    ? null
    : error
      ? 'Couldn’t scan this wallet. Tap to retry.'
      : !data
        ? null
        : risky
          ? `${risky} risky token${risky > 1 ? 's' : ''} holding ${usd(data.atRiskUsd)}`
          : data.holdings.length
            ? 'No risky tokens among your biggest holdings'
            : 'No tokens in this wallet yet'
  const healthTone = error || (risky && data?.counts.avoid) ? danger : risky ? warning : success

  return (
    <Surface variant="default" className="rounded-3xl" style={{ padding: 4 }}>
      <Row
        icon="pulse"
        tint={healthTone}
        title="Wallet health"
        detail={healthLine ?? <Skeleton className="mt-0.5 h-3.5 w-44 rounded" />}
        onPress={() => router.push('/wallet-health')}
      />
      {reclaim ? (
        <>
          <Separator className="mx-4" />
          <Row
            icon="trash-bin-outline"
            tint={success}
            title="Clean up empty accounts"
            detail={`Get back ${formatSol(reclaim.net)} SOL from ${reclaim.accounts} account${reclaim.accounts === 1 ? '' : 's'}`}
            onPress={() => router.push('/cleanup' as Href)}
          />
        </>
      ) : null}
    </Surface>
  )
}

function Row({
  icon,
  tint,
  title,
  detail,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap
  tint: string
  title: string
  detail: ReactNode
  onPress: () => void
}) {
  const muted = useThemeColor('muted')
  return (
    <PressableFeedback
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      className="flex-row items-center gap-3"
      style={{ borderRadius: 20, paddingHorizontal: 12, paddingVertical: 12 }}
    >
      <View className="size-10 items-center justify-center rounded-full" style={{ backgroundColor: `${tint}22` }}>
        <Ionicons name={icon} size={20} color={tint} />
      </View>
      <View className="flex-1">
        <Text className="text-[15px] font-semibold text-foreground">{title}</Text>
        {typeof detail === 'string' ? <Text className="text-[13px] leading-4.5 text-muted">{detail}</Text> : detail}
      </View>
      <Ionicons name="chevron-forward" size={18} color={muted} />
    </PressableFeedback>
  )
}
