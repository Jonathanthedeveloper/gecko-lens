// Shapes returned by the Gecko Lens proxy (../../proxy/src). Keep in sync.
export interface Candidate {
  mint: string
  name: string
  symbol: string
  imageUrl: string | null
  liquidityUsd: number | null
}

export interface IntakeInput {
  text?: string | null
  imageUri?: string | null
}

export interface IntakeResult {
  candidates: Candidate[]
  sourceText: string
  usedOcr: boolean
}
