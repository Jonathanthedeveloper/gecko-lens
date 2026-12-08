import { Ionicons } from '@expo/vector-icons'
import { SeekerConnectButton } from '@solana-mobile/seeker-connect-react-native'
import { fromUint8Array } from 'js-base64'
import { Button, Card, Chip, Separator, Spinner, useThemeColor } from 'heroui-native'
import { useState } from 'react'
import { Linking, Platform, Text, View } from 'react-native'
import { Attribution } from '@/components/ui/attribution'
import { Screen } from '@/components/layout/screen'
import { useSeekerWallet } from '@/components/providers/seeker-wallet-provider'
import { api } from '@/lib/api'
import { short } from '@/lib/format'
import { watchSlots } from '@/features/seeker/hooks'
import { useSeekerStore } from '@/stores/seeker'
import { walletErrorMessage } from '@/lib/wallet-errors'

const IS_SEEKER = Platform.OS === 'android' && (Platform.constants as { Model?: string }).Model === 'Seeker'

export default function ProfileScreen() {
  const wallet = useSeekerWallet()
  const status = useSeekerStore((s) => s.status)
  const save = useSeekerStore((s) => s.setStatus)
  const [busy, setBusy] = useState<string | null>(null)
  const [message, setMessage] = useState<{ text: string; tone: 'danger' | 'success' } | null>(null)
  const [accent, success] = useThemeColor(['accent', 'success'])

  async function run(label: string, fn: () => Promise<string | void>) {
    setBusy(label)
    setMessage(null)
    try {
      const text = await fn()
      if (text) setMessage({ text, tone: 'success' })
    } catch (e) {
      setMessage({ text: walletErrorMessage(e), tone: 'danger' })
    } finally {
      setBusy(null)
    }
  }

  /** Sign in with Solana (free, no transaction), then the proxy verifies it and checks SGT + SKR on mainnet. */
  const signInAndCheck = () =>
    run('signin', async () => {
      const n = await api.nonce()
      const result = await wallet.signIn({
        domain: n.domain,
        statement: n.statement,
        uri: wallet.identity.uri,
        version: '1',
        chainId: wallet.chain,
        nonce: n.nonce,
        issuedAt: n.issuedAt,
        expirationTime: n.expirationTime,
        address: wallet.account?.address,
      })
      const next = await api.verifySeeker({
        address: result.address,
        signedMessage: fromUint8Array(result.signedMessage),
        signature: fromUint8Array(result.signature),
      })
      await save(next)
      return next.genesis.holds
        ? `Verified Seeker Genesis holder #${next.genesis.memberNumber}. Perks unlocked.`
        : next.skr.balance > 0
          ? `Verified. ${next.skr.balance.toLocaleString('en-US')} SKR found: perks unlocked.`
          : 'Signed in. No Seeker Genesis Token or SKR in this wallet.'
    })

  return (
    <Screen>
      <Text className="pt-4 text-3xl font-black text-foreground">Wallet</Text>

      <Card>
        <Card.Body className="gap-3">
          {wallet.account ? (
            <>
              <View className="flex-row items-center gap-3">
                <Ionicons name="wallet" size={24} color={accent} />
                <View className="flex-1">
                  <Text className="text-xs text-muted">Connected · Solana mainnet</Text>
                  <Text className="font-mono text-base font-semibold text-foreground">{short(wallet.account.address)}</Text>
                </View>
              </View>
              <Button variant="primary" isDisabled={!!busy} onPress={signInAndCheck}>
                {busy === 'signin' ? <Spinner size="sm" color="white" /> : null}
                <Button.Label>Sign in with Solana & check perks</Button.Label>
              </Button>
              <Button
                variant="ghost"
                isDisabled={!!busy}
                onPress={() =>
                  run('disconnect', async () => {
                    await wallet.disconnect()
                    await save(null)
                  })
                }
              >
                <Button.Label>Disconnect</Button.Label>
              </Button>
            </>
          ) : (
            <>
              <Text className="text-base text-foreground">Connect to buy in one tap and unlock Seeker perks.</Text>
              {IS_SEEKER ? (
                <SeekerConnectButton
                  style={{ height: 56 }}
                  variant="connect"
                  onPress={() => run('connect', async () => void (await wallet.connect()))}
                />
              ) : (
                <Button isDisabled={!!busy} onPress={() => run('connect', async () => void (await wallet.connect()))}>
                  {busy === 'connect' ? <Spinner size="sm" color="white" /> : null}
                  <Button.Label>Connect wallet</Button.Label>
                </Button>
              )}
              <Text className="text-xs text-muted">Uses Mobile Wallet Adapter: Seed Vault, Solflare, Jupiter Mobile or Fake Wallet.</Text>
            </>
          )}
          {message ? <Text className={message.tone === 'danger' ? 'text-sm text-danger' : 'text-sm text-success'}>{message.text}</Text> : null}
        </Card.Body>
      </Card>

      <Card>
        <Card.Body className="gap-3">
          <Text className="text-lg font-bold text-foreground">Seeker perks</Text>
          <View className="flex-row flex-wrap gap-2">
            <Chip color={status?.genesis.holds ? 'success' : 'default'} variant={status?.genesis.holds ? 'primary' : 'secondary'}>
              <Chip.Label>{status?.genesis.holds ? `Genesis #${status.genesis.memberNumber}` : 'No Genesis Token'}</Chip.Label>
            </Chip>
            <Chip color={status?.skr.balance ? 'success' : 'default'} variant={status?.skr.balance ? 'primary' : 'secondary'}>
              <Chip.Label>{status ? `${status.skr.balance.toLocaleString('en-US')} SKR` : 'SKR not checked'}</Chip.Label>
            </Chip>
            {IS_SEEKER ? (
              <Chip color="accent" variant="soft">
                <Chip.Label>Seeker device</Chip.Label>
              </Chip>
            ) : null}
          </View>
          <Separator />
          <Perk icon="star" text={`Watchlist slots: ${watchSlots(status) === Infinity ? 'unlimited' : watchSlots(status)}`} color={success} />
          <Perk icon="ribbon" text="Seeker Genesis Token: unlimited watchlist + priority alerts" color={accent} />
          <Perk icon="diamond" text="Hold any SKR: 25 watchlist slots + SKR badge" color={accent} />
          <Text className="text-xs text-muted">Verified by signing a message (no fee) and checking mainnet. Nothing is sent from your wallet.</Text>
        </Card.Body>
      </Card>

      <Card>
        <Card.Body className="gap-2">
          <Text className="text-lg font-bold text-foreground">About</Text>
          <Text className="text-sm text-muted">
            Gecko Lens turns CoinGecko on-chain data (token info, holders, pools, trades and OHLCV via GeckoTerminal) into a plain
            verdict. It is not financial advice.
          </Text>
          <Button variant="ghost" onPress={() => Linking.openURL('https://www.coingecko.com/en/api/')}>
            <Button.Label>CoinGecko API</Button.Label>
          </Button>
        </Card.Body>
      </Card>
      <Attribution />
    </Screen>
  )
}

function Perk({ icon, text, color }: { icon: keyof typeof Ionicons.glyphMap; text: string; color: string }) {
  return (
    <View className="flex-row items-center gap-3">
      <Ionicons name={icon} size={18} color={color} />
      <Text className="flex-1 text-sm text-foreground">{text}</Text>
    </View>
  )
}
