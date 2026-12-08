import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { PropsWithChildren } from 'react'
import { SeekerWalletProvider } from '@/components/providers/seeker-wallet-provider'
import { AppConfig } from '@/lib/app-config'

const queryClient = new QueryClient()

export function AppProviders({ children }: PropsWithChildren) {
  return (
    <QueryClientProvider client={queryClient}>
      <SeekerWalletProvider cluster={AppConfig.cluster} identity={AppConfig.identity}>
        {children}
      </SeekerWalletProvider>
    </QueryClientProvider>
  )
}
