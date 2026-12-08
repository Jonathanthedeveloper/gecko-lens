import { PageHeader } from '@/components/layout/page-header'
import { Screen } from '@/components/layout/screen'
import { Attribution } from '@/components/ui/attribution'
import { PerksCard } from '@/features/seeker/components/perks-card'
import { WalletCard } from '@/features/seeker/components/wallet-card'
import { useSeekerWallet } from '@/components/providers/seeker-wallet-provider'
import { HealthCard } from '@/features/wallet/components/health-card'

export default function WalletScreen() {
  const owner = useSeekerWallet().account?.address
  return (
    <Screen header={<PageHeader large title="Wallet" subtitle="Connect, check your holdings, unlock perks" />}>
      <WalletCard />
      {owner ? <HealthCard owner={owner} /> : null}
      <PerksCard />
      <Attribution />
    </Screen>
  )
}
