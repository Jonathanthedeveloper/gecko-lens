// One-tap buy via the official Jupiter SDK (@jup-ag/api, Swap API v1).
// The proxy builds the transaction; the user's wallet signs and sends it through Mobile Wallet Adapter.
import { createJupiterApiClient, type QuoteResponse } from '@jup-ag/api'

export interface JupEnv {
  JUPITER_API_KEY?: string
}

const jup = (env: JupEnv) => createJupiterApiClient(env.JUPITER_API_KEY ? { apiKey: env.JUPITER_API_KEY } : undefined)

export function quote(env: JupEnv, p: { inputMint: string; outputMint: string; amount: number; slippageBps?: number }) {
  return jup(env).quoteGet({
    inputMint: p.inputMint,
    outputMint: p.outputMint,
    amount: p.amount,
    slippageBps: p.slippageBps ?? 100,
    restrictIntermediateTokens: true,
  })
}

export function buildSwap(env: JupEnv, userPublicKey: string, quoteResponse: QuoteResponse) {
  return jup(env).swapPost({
    swapRequest: {
      userPublicKey,
      quoteResponse,
      dynamicComputeUnitLimit: true,
      wrapAndUnwrapSol: true,
    },
  })
}
