import { Ionicons } from '@expo/vector-icons'
import { Button, Chip, Separator, Spinner, Surface, useThemeColor } from 'heroui-native'
import { useNotify } from '@/hooks/notify'
import { Text, View } from 'react-native'
import { useSeekerWallet } from '@/components/providers/seeker-wallet-provider'
import { walletErrorMessage } from '@/lib/wallet-errors'
import { useSeekerStore } from '@/stores/seeker'
import { IS_SEEKER_DEVICE, useSeekerVerify, verifyMessage } from '../hooks'

const PERKS: { icon: keyof typeof Ionicons.glyphMap; title: string; detail: string; perk: string }[] = [
  {
    icon: 'ribbon',
    title: 'Seeker Genesis Token',
    detail: 'Unlimited slots + priority alerts',
    perk: 'genesis-badge',
  },
  { icon: 'diamond', title: 'Hold any SKR', detail: '25 slots + SKR badge', perk: 'skr-badge' },
]

export function PerksCard() {
  const wallet = useSeekerWallet()
  const status = useSeekerStore((s) => s.status)
  const verify = useSeekerVerify()
  const toast = useNotify()
  const [accent, accentForeground, success, muted] = useThemeColor(['accent', 'accent-foreground', 'success', 'muted'])

  const state: Record<string, string> = {
    'genesis-badge': status?.genesis.holds
      ? `Genesis #${status.genesis.memberNumber}`
      : status
        ? 'Locked'
        : 'Not checked',
    'skr-badge': status
      ? status.skr.balance
        ? `${status.skr.balance.toLocaleString('en-US')} SKR`
        : 'Locked'
      : 'Not checked',
  }

  return (
    <Surface variant="default" className="gap-4 rounded-3xl p-4">
      <View className="flex-row items-center justify-between">
        <View>
          <Text className="font-display-semibold text-lg text-foreground">Seeker perks</Text>
        </View>
        {IS_SEEKER_DEVICE ? (
          <Chip size="sm" variant="soft" color="accent">
            <Chip.Label>Seeker device</Chip.Label>
          </Chip>
        ) : null}
      </View>

      <Separator />
      {PERKS.map((p) => {
        const unlocked = !!status?.perks.includes(p.perk)
        return (
          <View key={p.perk} className="flex-row items-center gap-3">
            <View className="size-10 items-center justify-center rounded-full bg-accent/10">
              <Ionicons name={p.icon} size={18} color={accent} />
            </View>
            <View className="flex-1">
              <Text className="text-[15px] font-semibold text-foreground">{p.title}</Text>
              <Text className="text-xs text-muted">{p.detail}</Text>
            </View>
            <View
              className={unlocked ? 'rounded-full bg-success/15' : 'rounded-full bg-surface-secondary'}
              style={{ paddingHorizontal: 10, paddingVertical: 4 }}
            >
              <Text className="text-xs font-semibold" style={{ color: unlocked ? success : muted }}>
                {state[p.perk]}
              </Text>
            </View>
          </View>
        )
      })}

      <Button
        variant={status ? 'secondary' : 'primary'}
        isDisabled={!wallet.account || verify.isPending}
        onPress={() =>
          verify.mutate(undefined, {
            onSuccess: (s) =>
              toast.show({
                variant: s.perks.length ? 'success' : 'default',
                label: 'Verified',
                description: verifyMessage(s),
              }),
            onError: (e) =>
              toast.show({ variant: 'danger', label: 'Verification failed', description: walletErrorMessage(e) }),
          })
        }
      >
        {verify.isPending ? (
          <Spinner size="sm" color={status ? accent : accentForeground} />
        ) : (
          <Ionicons name="shield-checkmark" size={18} color={status ? accent : accentForeground} />
        )}
        <Button.Label>{status ? 'Check again' : 'Verify with Solana sign-in'}</Button.Label>
      </Button>
      <Text className="text-center text-xs leading-4 text-muted">
        {wallet.account
          ? 'You sign a message (no fee) and we check mainnet.'
          : 'Connect a wallet first to verify your perks.'}
      </Text>
    </Surface>
  )
}
