// One-tap buy via the official Jupiter SDK (@jup-ag/api, Swap API v1).
// The proxy builds the transaction; the user's wallet signs and sends it through Mobile Wallet Adapter.
import { createJupiterApiClient, type QuoteResponse } from '@jup-ag/api'

export interface JupEnv {
  JUPITER_API_KEY?: string
}

const jup = (env: JupEnv) => createJupiterApiClient(env.JUPITER_API_KEY ? { apiKey: env.JUPITER_API_KEY } : undefined)

/**
 * `amount` is raw base units as a decimal string. It stays a string all the way to Jupiter's query string:
 * as a JS number, balances above 2^53 (easy with billion-supply memecoins) would be rounded, sometimes up past
 * what the wallet holds. The SDK types it as number but only ever stringifies it.
 */
export function quote(env: JupEnv, p: { inputMint: string; outputMint: string; amount: string; slippageBps?: number }) {
  return jup(env).quoteGet({
    inputMint: p.inputMint,
    outputMint: p.outputMint,
    amount: p.amount as unknown as number,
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
