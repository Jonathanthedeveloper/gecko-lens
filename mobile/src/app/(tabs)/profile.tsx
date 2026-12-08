import { PageHeader } from '@/components/layout/page-header'
import { Screen } from '@/components/layout/screen'
import { Attribution } from '@/components/ui/attribution'
import { PerksCard } from '@/features/seeker/components/perks-card'
import { WalletCard } from '@/features/seeker/components/wallet-card'

export default function WalletScreen() {
  return (
    <Screen header={<PageHeader large title="Wallet" subtitle="Connect, buy and unlock Seeker perks" />}>
      <WalletCard />
      <PerksCard />
      <Attribution />
    </Screen>
  )
}
