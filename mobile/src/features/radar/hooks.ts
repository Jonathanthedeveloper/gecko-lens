import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'

/** Newest Solana pools with a verdict each. The proxy caches for two minutes. */
export function useRadar() {
  return useQuery({
    queryKey: ['radar'],
    queryFn: api.radar,
    staleTime: 60_000,
    refetchInterval: 120_000,
  })
}
