import { API_URL } from './config'
import type { Candidate } from '@/features/scan/types'
import type { SeekerStatus } from '@/features/seeker/types'
import type { SwapQuote } from '@/features/purchase/types'
import type { ScanResult } from '@/features/token/types'

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
    })
  } catch {
    throw new ApiError(0, 'No connection. Check your internet and try again.')
  }
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(res.status, body?.error ?? body?.errorMessage ?? `Request failed (${res.status})`)
  return body as T
}

export const api = {
  scan: (mint: string) => request<ScanResult>(`/v1/scan/${mint}`),
  resolve: (addresses: string[], query?: string) =>
    request<{ candidates: Candidate[] }>('/v1/resolve', {
      method: 'POST',
      body: JSON.stringify({ addresses, query }),
    }).then((r) => r.candidates),
  prices: (mints: string[]) =>
    request<{ prices: Record<string, { priceUsd: number | null; change24hPct: number | null }> }>(
      `/v1/prices?mints=${mints.join(',')}`,
    ).then((r) => r.prices),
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
