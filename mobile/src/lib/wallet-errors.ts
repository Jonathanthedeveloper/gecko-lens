import { SeekerConnectError } from '@solana-mobile/seeker-connect-react-native'

export function walletErrorMessage(e: unknown): string {
  if (e instanceof SeekerConnectError) {
    switch (e.code) {
      case 'no-wallet-found':
        return 'No Solana wallet found. Install a Mobile Wallet Adapter wallet (Seed Vault, Solflare, Jupiter Mobile, or Fake Wallet for testing).'
      case 'authorization-declined':
      case 'request-declined':
      case 'cancelled':
        return 'Cancelled in your wallet.'
      case 'session-closed':
        return 'The wallet session closed. If you approved, check your wallet history before trying again.'
      default:
        return e.message
    }
  }
  return e instanceof Error ? e.message : String(e)
}
