import { AppState } from 'react-native'
import { API_URL } from './config'
import type { Candidate } from '@/features/scan/types'
import type { SeekerStatus } from '@/features/seeker/types'
import type { SwapQuote } from '@/features/purchase/types'
import type { ScanResult } from '@/features/token/types'
import type { Radar } from '@/features/radar/types'
import type { CleanupPlan } from '@/features/cleanup/types'
import type { TokenBalance, SpendableToken, WalletHealth } from '@/features/wallet/types'

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

/** Resolves once the app is in the foreground. Some Android skins (MIUI) block network for background apps,
 * and a wallet hands control back a moment before the app is active again. */
export function whenActive(timeoutMs = 4000): Promise<void> {
  if (AppState.currentState === 'active') return Promise.resolve()
  return new Promise((resolve) => {
    const timer = setTimeout(done, timeoutMs)
    const sub = AppState.addEventListener('change', (state) => state === 'active' && done())
    function done() {
      clearTimeout(timer)
      sub.remove()
      resolve()
    }
  })
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response | undefined
  for (let attempt = 0; attempt < 2 && !res; attempt++) {
    await whenActive()
    try {
      res = await fetch(`${API_URL}${path}`, {
        ...init,
        headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
      })
    } catch {
      if (attempt === 0) await new Promise((r) => setTimeout(r, 1200))
    }
  }
  if (!res) throw new ApiError(0, 'No connection. Check your internet and try again.')
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(res.status, body?.error ?? body?.errorMessage ?? `Request failed (${res.status})`)
  return body as T
}

export const api = {
  /** `background` marks automatic re-checks (alerts) so they aren't counted as people scanning a token. */
  scan: (mint: string, { background = false } = {}) =>
    request<ScanResult>(`/v1/scan/${mint}${background ? '?bg=1' : ''}`),
  resolve: (addresses: string[], query?: string) =>
    request<{ candidates: Candidate[] }>('/v1/resolve', {
      method: 'POST',
      body: JSON.stringify({ addresses, query }),
    }).then((r) => r.candidates),
  prices: (mints: string[], opts: { liquidity?: boolean } = {}) =>
    request<{
      prices: Record<string, { priceUsd: number | null; change24hPct: number | null; liquidityUsd?: number | null }>
    }>(`/v1/prices?mints=${mints.join(',')}${opts.liquidity ? '&liquidity=1' : ''}`).then((r) => r.prices),
  radar: (page = 1) => request<Radar>(`/v1/radar?page=${page}`),
  walletHealth: (owner: string, fresh = false) =>
    request<WalletHealth>(`/v1/wallet/${owner}/health${fresh ? '?fresh=1' : ''}`),
  tokenBalance: (owner: string, mint: string) => request<TokenBalance>(`/v1/wallet/${owner}/balance/${mint}`),
  spendableTokens: (owner: string, fresh = false) =>
    request<{ tokens: SpendableToken[] }>(`/v1/wallet/${owner}/tokens${fresh ? '?fresh=1' : ''}`).then((r) => r.tokens),
  cleanupPlan: (owner: string, fresh = false) =>
    request<CleanupPlan>(`/v1/wallet/${owner}/cleanup${fresh ? '?fresh=1' : ''}`),
  skrName: (owner: string) => request<{ domain: string | null }>(`/v1/skr/${owner}`).then((r) => r.domain),
  swapQuote: (p: { inputMint: string; outputMint: string; amount: string; slippageBps?: string }) =>
    request<SwapQuote>(`/v1/swap/quote?${new URLSearchParams(p)}`),
  swapBuild: (userPublicKey: string, quoteResponse: SwapQuote) =>
    request<{ swapTransaction: string; lastValidBlockHeight: number }>('/v1/swap/build', {
      method: 'POST',
      body: JSON.stringify({ userPublicKey, quoteResponse }),
    }),
  xPost: (url: string) => request<{ text: string; author: string | null }>(`/v1/x?url=${encodeURIComponent(url)}`),
  nonce: () =>
    request<{ nonce: string; domain: string; statement: string; issuedAt: string; expirationTime: string }>(
      '/v1/auth/nonce',
    ),
  verifySeeker: (body: { address: string; signedMessage: string; signature: string }) =>
    request<SeekerStatus>('/v1/seeker/verify', { method: 'POST', body: JSON.stringify(body) }),
}
