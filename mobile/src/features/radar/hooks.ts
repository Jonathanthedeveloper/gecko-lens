import { useInfiniteQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { api } from '@/lib/api'
import type { RadarItem } from './types'

/**
 * Newest Solana pools with a verdict each, 20 a page, loaded as the user scrolls.
 * New pools keep arriving, so later pages can repeat earlier tokens: rows are de-duplicated by mint.
 */
export function useRadar() {
  const query = useInfiniteQuery({
    queryKey: ['radar'],
    queryFn: ({ pageParam }) => api.radar(pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    staleTime: 60_000,
    // Refetching every loaded page on a timer would cost a scan fan-out per page; pull to refresh instead.
    maxPages: 10,
  })

  const items = useMemo(() => {
    const seen = new Set<string>()
    const out: RadarItem[] = []
    for (const page of query.data?.pages ?? [])
      for (const it of page.items) {
        if (seen.has(it.mint)) continue
        seen.add(it.mint)
        out.push(it)
      }
    return out
  }, [query.data])

  const counts = useMemo(() => {
    const c = { avoid: 0, caution: 0, ok: 0 }
    for (const it of items) c[it.verdict]++
    return c
  }, [items])

  return { ...query, items, counts }
}
