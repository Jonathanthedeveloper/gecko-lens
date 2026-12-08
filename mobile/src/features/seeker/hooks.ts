import { useMutation } from '@tanstack/react-query'
import { fromUint8Array } from 'js-base64'
import { Platform } from 'react-native'
import { useSeekerWallet } from '@/components/providers/seeker-wallet-provider'
import { api } from '@/lib/api'
import { useSeekerStore } from '@/stores/seeker'
import type { SeekerStatus } from './types'

export const FREE_WATCH_SLOTS = 5

export function watchSlots(status: SeekerStatus | null | undefined): number {
  if (status?.perks.includes('watchlist-unlimited')) return Infinity
  if (status?.perks.includes('watchlist-25')) return 25
  return FREE_WATCH_SLOTS
}

export function useSeekerStatus() {
  return useSeekerStore((s) => s.status)
}

export function useWatchSlots() {
  return watchSlots(useSeekerStatus())
}

export function useHasPerk(perk: string) {
  return useSeekerStore((s) => !!s.status?.perks.includes(perk))
}

export const IS_SEEKER_DEVICE =
  Platform.OS === 'android' && (Platform.constants as { Model?: string }).Model === 'Seeker'

/** Sign in with Solana (free, no transaction), then the proxy verifies the signature and checks SGT + SKR on mainnet. */
export function useSeekerVerify() {
  const wallet = useSeekerWallet()
  const setStatus = useSeekerStore((s) => s.setStatus)
  return useMutation({
    mutationFn: async () => {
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
      const status = await api.verifySeeker({
        address: result.address,
        signedMessage: fromUint8Array(result.signedMessage),
        signature: fromUint8Array(result.signature),
      })
      setStatus(status)
      return status
    },
  })
}

export function verifyMessage(status: SeekerStatus) {
  if (status.genesis.holds) return `Seeker Genesis holder #${status.genesis.memberNumber}. Perks unlocked.`
  if (status.skr.balance > 0) return `${status.skr.balance.toLocaleString('en-US')} SKR found. Perks unlocked.`
  return 'No Seeker Genesis Token or SKR in this wallet.'
}
