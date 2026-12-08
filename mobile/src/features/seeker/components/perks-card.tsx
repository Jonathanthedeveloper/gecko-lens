import { Ionicons } from '@expo/vector-icons'
import { Button, Card, Chip, Separator, Spinner, useThemeColor } from 'heroui-native'
import { useNotify } from '@/hooks/notify'
import { Text, View } from 'react-native'
import { useSeekerWallet } from '@/components/providers/seeker-wallet-provider'
import { walletErrorMessage } from '@/lib/wallet-errors'
import { useSeekerStore } from '@/stores/seeker'
import { IS_SEEKER_DEVICE, useSeekerVerify, verifyMessage, watchSlots } from '../hooks'

const PERKS: { icon: keyof typeof Ionicons.glyphMap; title: string; detail: string; perk: string }[] = [
  {
    icon: 'ribbon',
    title: 'Seeker Genesis Token',
    detail: 'Unlimited watchlist + priority alerts',
    perk: 'genesis-badge',
  },
  { icon: 'diamond', title: 'Hold any SKR', detail: '25 watchlist slots + SKR badge', perk: 'skr-badge' },
]

export function PerksCard() {
  const wallet = useSeekerWallet()
  const status = useSeekerStore((s) => s.status)
  const verify = useSeekerVerify()
  const toast = useNotify()
  const [accent, accentForeground, success, muted] = useThemeColor(['accent', 'accent-foreground', 'success', 'muted'])
  const slots = watchSlots(status)

  return (
    <Card className="gap-4">
      <View className="flex-row items-center justify-between">
        <Text className="font-display-semibold text-lg text-foreground">Seeker perks</Text>
        {IS_SEEKER_DEVICE ? (
          <Chip size="sm" variant="soft" color="accent">
            <Chip.Label>Seeker device</Chip.Label>
          </Chip>
        ) : null}
      </View>

      <View className="flex-row flex-wrap gap-2">
        <Chip
          variant={status?.genesis.holds ? 'primary' : 'secondary'}
          color={status?.genesis.holds ? 'success' : 'default'}
        >
          <Chip.Label>
            {status?.genesis.holds
              ? `Genesis #${status.genesis.memberNumber}`
              : status
                ? 'No Genesis Token'
                : 'Genesis not checked'}
          </Chip.Label>
        </Chip>
        <Chip
          variant={status?.skr.balance ? 'primary' : 'secondary'}
          color={status?.skr.balance ? 'success' : 'default'}
        >
          <Chip.Label>{status ? `${status.skr.balance.toLocaleString('en-US')} SKR` : 'SKR not checked'}</Chip.Label>
        </Chip>
        <Chip variant="secondary">
          <Chip.Label>{slots === Infinity ? 'Unlimited' : slots} watch slots</Chip.Label>
        </Chip>
      </View>

      <Separator />
      {PERKS.map((p) => {
        const unlocked = !!status?.perks.includes(p.perk)
        return (
          <View key={p.perk} className="flex-row items-center gap-3">
            <View className="h-10 w-10 items-center justify-center rounded-full bg-accent/10">
              <Ionicons name={p.icon} size={18} color={accent} />
            </View>
            <View className="flex-1">
              <Text className="text-[15px] font-semibold text-foreground">{p.title}</Text>
              <Text className="text-xs text-muted">{p.detail}</Text>
            </View>
            <Ionicons
              name={unlocked ? 'checkmark-circle' : 'lock-closed'}
              size={20}
              color={unlocked ? success : muted}
            />
          </View>
        )
      })}

      <Button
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
          <Spinner size="sm" color={accentForeground} />
        ) : (
          <Ionicons name="shield-checkmark" size={18} color={accentForeground} />
        )}
        <Button.Label>{status ? 'Check again' : 'Sign in with Solana to verify'}</Button.Label>
      </Button>
      <Text className="text-center text-xs leading-4 text-muted">
        {wallet.account
          ? 'You sign a message (no fee) and we check mainnet. Nothing leaves your wallet.'
          : 'Connect a wallet first to verify your perks.'}
      </Text>
    </Card>
  )
}
