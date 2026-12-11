import { DappIdentity } from '@solana-mobile/seeker-connect-react-native'
import { createSolanaMainnet, SolanaCluster } from '@wallet-ui/react-native-kit'
import { RPC_URL } from '@/lib/config'

export class AppConfig {
  // CoinGecko data, Jupiter swaps, the Seeker Genesis Token and SKR all live on mainnet.
  static cluster: SolanaCluster = createSolanaMainnet({ url: RPC_URL })
  // identity.uri must be https and should match SIWS_DOMAIN in proxy/wrangler.toml.
  static identity: DappIdentity = { name: 'Gecko Lens', uri: 'https://gecko-lens-api.gecko-lens-api.workers.dev', icon: 'favicon.png' }
}
