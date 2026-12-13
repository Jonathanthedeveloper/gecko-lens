import { Ionicons } from '@expo/vector-icons'
import { SeekerConnectButton } from '@solana-mobile/seeker-connect-react-native'
import * as Clipboard from 'expo-clipboard'
import * as Haptics from 'expo-haptics'
import { Button, PressableFeedback, Skeleton, Spinner, useThemeColor } from 'heroui-native'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { useSeekerWallet } from '@/components/providers/seeker-wallet-provider'
import { BrandMark } from '@/components/ui/brand-mark'
import { useNotify } from '@/hooks/notify'
import { money, short } from '@/lib/format'
import { BRAND } from '@/lib/theme'
import { walletErrorMessage } from '@/lib/wallet-errors'
import { useSkrName, useWalletHealth } from '@/features/wallet/hooks'
import { usePreferencesStore } from '@/stores/preferences'
import { useSeekerStore } from '@/stores/seeker'
import { useIsDark } from '@/hooks/theme'
import { IS_SEEKER_DEVICE } from '../hooks'

const NUMBERS = { fontVariant: ['tabular-nums' as const] }
/**
 * The hero is a deep brand-green card. On the light theme plain ink stands out; on the dark theme ink is
 * almost the page colour, so it gets a greener fill and a faint lime edge to keep it reading as the hero.
 */
function useHeroStyle() {
  const dark = useIsDark()
  return {
    backgroundColor: dark ? '#122a12' : BRAND.ink,
    borderColor: dark ? 'rgba(180,240,60,0.22)' : 'transparent',
    borderWidth: 1,
    borderRadius: 28,
    overflow: 'hidden' as const,
  }
}

const SOFT = 'rgba(255,255,255,0.64)'
const HAIRLINE = 'rgba(255,255,255,0.12)'

const BENEFITS: { icon: keyof typeof Ionicons.glyphMap; text: string }[] = [
  { icon: 'flash', text: 'Buy in one tap after a verdict' },
  { icon: 'pulse', text: 'See which of your tokens look risky' },
  { icon: 'ribbon', text: 'Unlock Seeker perks' },
]

/** Dark hero at the top of the Wallet tab: the connect pitch, or the connected wallet's total at a glance. */
export function WalletCard() {
  const wallet = useSeekerWallet()
  const toast = useNotify()
  const [busy, setBusy] = useState(false)
  const owner = wallet.account?.address
  const { data: skr } = useSkrName(owner)
  const health = useWalletHealth(owner)
  const accentForeground = useThemeColor('accent-foreground')
  const HERO = useHeroStyle()

  async function connect() {
    setBusy(true)
    try {
      await wallet.connect()
      toast.show({ variant: 'success', label: 'Wallet connected' })
    } catch (e) {
      toast.show({ variant: 'danger', label: 'Could not connect', description: walletErrorMessage(e) })
    } finally {
      setBusy(false)
    }
  }

  if (!owner) {
    return (
      <View className="gap-5 p-6" style={HERO}>
        <View className="flex-row items-center gap-3">
          <BrandMark size={44} tile />
          <View className="flex-1">
            <Text className="font-display-semibold text-xl text-white">Connect your wallet</Text>
            <Text className="text-[13px]" style={{ color: SOFT }}>
              Gecko Lens never holds your funds
            </Text>
          </View>
        </View>
        <View className="gap-3">
          {BENEFITS.map((b) => (
            <View key={b.text} className="flex-row items-center gap-3">
              <Ionicons name={b.icon} size={18} color={BRAND.lime} />
              <Text className="flex-1 text-[15px] text-white">{b.text}</Text>
            </View>
          ))}
        </View>
        {IS_SEEKER_DEVICE ? (
          <SeekerConnectButton style={{ height: 56 }} variant="connect" onPress={connect} />
        ) : (
          <Button size="lg" isDisabled={busy} onPress={connect}>
            {busy ? (
              <Spinner size="sm" color={accentForeground} />
            ) : (
              <Ionicons name="wallet" size={18} color={accentForeground} />
            )}
            <Button.Label>Connect wallet</Button.Label>
          </Button>
        )}
        <Text className="text-center text-xs" style={{ color: SOFT }}>
          Mobile Wallet Adapter · Seed Vault, Phantom, Solflare, Jupiter
        </Text>
      </View>
    )
  }

  const data = health.data
  const tokens = data ? data.holdings.length : 0
  const atRisk = data?.atRiskUsd ?? 0
  const copy = async () => {
    await Clipboard.setStringAsync(owner)
    if (usePreferencesStore.getState().haptics) Haptics.selectionAsync().catch(() => {})
    toast.show({ label: 'Address copied' })
  }

  return (
    <View className="gap-5 p-5" style={HERO}>
      <PressableFeedback
        accessibilityRole="button"
        accessibilityLabel={`Copy wallet address ${short(owner)}`}
        onPress={copy}
        className="flex-row items-center gap-2 self-start rounded-full py-1.5"
        style={{ backgroundColor: 'rgba(255,255,255,0.08)', paddingLeft: 12, paddingRight: 12 }}
      >
        <View className="size-2 rounded-full" style={{ backgroundColor: BRAND.lime }} />
        <Text className="text-[13px] font-semibold text-white">{skr ?? short(owner)}</Text>
        <Ionicons name="copy-outline" size={14} color={SOFT} />
      </PressableFeedback>

      <View className="gap-1">
        <Text className="text-xs font-semibold uppercase tracking-[1.5px]" style={{ color: SOFT }}>
          Wallet value
        </Text>
        <View className="h-12 justify-center">
          {health.isLoading ? (
            <Skeleton className="h-9 w-40 rounded-lg" />
          ) : (
            <Text className="font-display text-white" style={[NUMBERS, { fontSize: 40, lineHeight: 48 }]}>
              {data ? money(data.totalUsd) : '—'}
            </Text>
          )}
        </View>
      </View>

      <View className="flex-row" style={{ borderTopWidth: 1, borderColor: HAIRLINE, paddingTop: 16, gap: 12 }}>
        <Stat label="SOL" value={data ? formatAmount(data.sol.amount) : '—'} />
        <Stat label="Tokens" value={data ? String(tokens) : '—'} />
        <Stat label="At risk" value={data ? money(atRisk) : '—'} color={atRisk > 0 ? '#ff8a7a' : undefined} />
      </View>
    </View>
  )
}

function formatAmount(n: number) {
  return n.toLocaleString('en-US', { maximumFractionDigits: n < 1 ? 4 : 2 })
}

function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <View className="flex-1" style={{ gap: 2 }}>
      <Text numberOfLines={1} className="text-xs" style={{ color: SOFT }}>
        {label}
      </Text>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        className="font-display-semibold text-white"
        style={[NUMBERS, { fontSize: 18 }, color ? { color } : null]}
      >
        {value}
      </Text>
    </View>
  )
}

/** Quiet text button at the foot of the Wallet tab; disconnecting is rare, so it stays out of the way. */
export function DisconnectLink() {
  const wallet = useSeekerWallet()
  const setStatus = useSeekerStore((s) => s.setStatus)
  const [busy, setBusy] = useState(false)
  const danger = useThemeColor('danger')
  if (!wallet.account) return null
  return (
    <Button
      variant="ghost"
      size="sm"
      isDisabled={busy}
      className="self-center"
      onPress={async () => {
        setBusy(true)
        await wallet.disconnect().catch(() => {})
        setStatus(null)
        setBusy(false)
      }}
    >
      <Ionicons name="log-out-outline" size={16} color={danger} />
      <Button.Label className="text-danger">Disconnect wallet</Button.Label>
    </Button>
  )
}
