// Sign in with Solana (SIWS) verification + Seeker Genesis Token and SKR checks.
import { getSeekerGenesisTokens } from '@solana-mobile/skr-genesis-token'
import { address, createSolanaRpc, getAddressEncoder } from '@solana/kit'

export const SKR_MINT = 'SKRbvo6Gf7GondiT3BbTfuRDPqLWei4j2Qy2NPGZhW3'
const NONCE_TTL_MS = 10 * 60_000

export interface SeekerEnv {
  NONCE_SECRET?: string
  RPC_URL?: string
  SIWS_DOMAIN?: string
}

const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')

async function hmac(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data))).slice(0, 32)
}

/** Stateless nonce: expiry + random + HMAC, all hex so it satisfies the SIWS alphanumeric rule. */
export async function createNonce(env: SeekerEnv) {
  if (!env.NONCE_SECRET) throw new Error('NONCE_SECRET is not set')
  const expires = Date.now() + NONCE_TTL_MS
  const head = expires.toString(16).padStart(12, '0') + hex(crypto.getRandomValues(new Uint8Array(8)))
  const nonce = head + (await hmac(env.NONCE_SECRET, head))
  return {
    nonce,
    domain: env.SIWS_DOMAIN ?? 'gecko-lens-api.gecko-lens-api.workers.dev',
    statement: 'Sign in to Gecko Lens to unlock Seeker perks. This costs nothing and sends no transaction.',
    issuedAt: new Date().toISOString(),
    expirationTime: new Date(expires).toISOString(),
  }
}

async function checkNonce(env: SeekerEnv, nonce: string): Promise<boolean> {
  if (!env.NONCE_SECRET || !/^[0-9a-f]{60}$/.test(nonce)) return false
  const head = nonce.slice(0, 28)
  if (parseInt(head.slice(0, 12), 16) < Date.now()) return false
  return (await hmac(env.NONCE_SECRET, head)) === nonce.slice(28)
}

const b64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

export async function verifySignIn(env: SeekerEnv, body: { address: string; signedMessage: string; signature: string }) {
  const message = new TextDecoder().decode(b64(body.signedMessage))
  const lines = message.split('\n')
  const domain = lines[0]?.split(' wants you to sign in')[0]
  const signedAddress = lines[1]?.trim()
  const nonce = lines.find((l) => l.startsWith('Nonce: '))?.slice(7).trim() ?? ''

  if (domain !== (env.SIWS_DOMAIN ?? 'gecko-lens-api.gecko-lens-api.workers.dev')) throw new Error('Wrong sign-in domain')
  if (signedAddress !== body.address) throw new Error('Address does not match the signed message')
  if (!(await checkNonce(env, nonce))) throw new Error('Sign-in expired, try again')

  const pubkey = getAddressEncoder().encode(address(body.address))
  const key = await crypto.subtle.importKey('raw', new Uint8Array(pubkey), { name: 'Ed25519' }, false, ['verify'])
  const ok = await crypto.subtle.verify('Ed25519', key, b64(body.signature), b64(body.signedMessage))
  if (!ok) throw new Error('Signature is not valid')
  return body.address
}

export interface SeekerStatus {
  address: string
  genesis: { holds: boolean; mint?: string; memberNumber?: string }
  skr: { balance: number }
  perks: string[]
}

export async function seekerStatus(env: SeekerEnv, owner: string): Promise<SeekerStatus> {
  const rpc = createSolanaRpc(env.RPC_URL || 'https://api.mainnet-beta.solana.com')
  const [sgts, skrAccounts] = await Promise.all([
    getSeekerGenesisTokens(rpc, address(owner)).catch(() => []),
    rpc
      .getTokenAccountsByOwner(address(owner), { mint: address(SKR_MINT) }, { encoding: 'jsonParsed' })
      .send()
      .catch(() => null),
  ])
  let balance = 0
  for (const acc of skrAccounts?.value ?? []) {
    const parsed = (acc.account.data as any)?.parsed?.info?.tokenAmount?.uiAmount
    balance += Number(parsed ?? 0)
  }
  const sgt = sgts[0]
  const perks: string[] = []
  if (sgt) perks.push('genesis-badge', 'watchlist-unlimited', 'priority-alerts')
  if (balance > 0) perks.push('skr-badge', 'watchlist-25')
  return {
    address: owner,
    genesis: sgt ? { holds: true, mint: sgt.mint, memberNumber: sgt.memberNumber.toString() } : { holds: false },
    skr: { balance },
    perks,
  }
}
