import { Ionicons } from '@expo/vector-icons'
import { SeekerConnectButton } from '@solana-mobile/seeker-connect-react-native'
import * as Clipboard from 'expo-clipboard'
import { Avatar, Button, Card, Spinner, useThemeColor } from 'heroui-native'
import { useNotify } from '@/hooks/notify'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { useSeekerWallet } from '@/components/providers/seeker-wallet-provider'
import { BrandMark } from '@/components/ui/brand-mark'
import { short } from '@/lib/format'
import { walletErrorMessage } from '@/lib/wallet-errors'
import { useSeekerStore } from '@/stores/seeker'
import { useSkrName } from '@/features/wallet/hooks'
import { IS_SEEKER_DEVICE } from '../hooks'

export function WalletCard() {
  const wallet = useSeekerWallet()
  const toast = useNotify()
  const setStatus = useSeekerStore((s) => s.setStatus)
  const [busy, setBusy] = useState(false)
  const { data: skr } = useSkrName(wallet.account?.address)
  const [accentForeground, muted] = useThemeColor(['accent-foreground', 'muted'])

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

  if (!wallet.account) {
    return (
      <Card className="items-center gap-3 p-6">
        <BrandMark size={56} tile />
        <Text className="text-center font-display-semibold text-lg text-foreground">Connect your wallet</Text>
        <Text className="text-center text-sm leading-5 text-muted">
          Buy in one tap after a verdict and unlock Seeker perks. Gecko Lens never holds your funds.
        </Text>
        <View className="w-full pt-1">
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
        </View>
        <Text className="text-center text-xs text-muted">
          Mobile Wallet Adapter · Seed Vault, Phantom, Solflare, Jupiter
        </Text>
      </Card>
    )
  }

  return (
    <Card className="gap-4">
      <View className="flex-row items-center gap-3">
        <Avatar size="md" color="accent" variant="soft" alt="Wallet" className="rounded-full">
          <Avatar.Fallback>
            <Ionicons name="wallet" size={18} color={muted} />
          </Avatar.Fallback>
        </Avatar>
        <View className="flex-1">
          <Text className="text-xs text-muted">
            {skr ? `${short(wallet.account.address)} · Solana mainnet` : 'Connected · Solana mainnet'}
          </Text>
          {skr ? (
            <Text className="font-display-semibold text-base text-foreground">{skr}</Text>
          ) : (
            <Text className="font-mono text-base font-semibold text-foreground">{short(wallet.account.address)}</Text>
          )}
        </View>
        <Button
          size="sm"
          variant="ghost"
          onPress={async () => {
            await Clipboard.setStringAsync(wallet.account!.address)
            toast.show({ label: 'Address copied' })
          }}
        >
          <Ionicons name="copy-outline" size={16} color={muted} />
        </Button>
      </View>
      <Button
        variant="secondary"
        isDisabled={busy}
        onPress={async () => {
          setBusy(true)
          await wallet.disconnect().catch(() => {})
          setStatus(null)
          setBusy(false)
        }}
      >
        <Button.Label>Disconnect</Button.Label>
      </Button>
    </Card>
  )
}
