import type { Verdict } from '@/features/token/types'

export interface SavedToken {
  mint: string
  name: string
  symbol: string
  imageUrl: string | null
  verdict: Verdict
  score?: number
  savedAt: number
}
