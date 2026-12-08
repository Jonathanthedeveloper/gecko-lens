// Shapes returned by the Gecko Lens proxy (../../proxy/src). Keep in sync.
/** Jupiter Swap API v1 quote (subset of @jup-ag/api QuoteResponse; passed back unchanged to /v1/swap/build). */
export interface SwapQuote {
  inputMint: string
  outputMint: string
  inAmount: string
  outAmount: string
  priceImpactPct: string
  slippageBps: number
  routePlan: { swapInfo: { label?: string } }[]
  [key: string]: unknown
}
