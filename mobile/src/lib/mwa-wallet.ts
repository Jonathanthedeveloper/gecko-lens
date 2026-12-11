/**
 * Plain Mobile Wallet Adapter backend for phones that aren't a Seeker.
 *
 * Seeker Connect replays a cached auth token in a fresh session for every request, which suits the
 * Seeker's own wallet but some MWA wallets (Phantom) reject. Here every request runs in one
 * session that authorizes first (reusing the token when the wallet accepts it, else asking again),
 * then signs. Same method shapes as the SeekerConnect client the provider uses.
 */
import type {
  DappIdentity,
  SeekerSignInPayload,
  SeekerSignInResult,
  StoredAuthorization,
} from '@solana-mobile/seeker-connect-react-native'
import { transact, type MobileWallet } from '@solana-mobile/mobile-wallet-adapter-protocol'
import { getBase58Decoder, getBase58Encoder } from '@solana/kit'
import { fromUint8Array, toUint8Array } from 'js-base64'
import AsyncStorage from '@react-native-async-storage/async-storage'

const KEY = 'mwa-authorization'

let config: { chain: string; identity: DappIdentity } | null = null

const b58 = (bytes: Uint8Array) => getBase58Decoder().decode(bytes)
const fromB58 = (address: string) => new Uint8Array(getBase58Encoder().encode(address))

async function load(): Promise<StoredAuthorization | null> {
  const raw = await AsyncStorage.getItem(KEY)
  return raw ? (JSON.parse(raw) as StoredAuthorization) : null
}

async function save(next: StoredAuthorization | null) {
  if (next) await AsyncStorage.setItem(KEY, JSON.stringify(next))
  else await AsyncStorage.removeItem(KEY)
}

function settings() {
  if (!config) throw new Error('MWA wallet is not configured')
  return config
}

type AuthResult = Awaited<ReturnType<MobileWallet['authorize']>>
type AuthorizeParams = Parameters<MobileWallet['authorize']>[0] & { chain?: unknown }

/** Authorizes inside the session: the cached token first, a fresh prompt if the wallet refuses it. */
async function authorize(wallet: MobileWallet, signIn?: SeekerSignInPayload): Promise<AuthResult> {
  const { chain, identity } = settings()
  const cached = await load()
  const base = { identity, chain, ...(signIn ? { sign_in_payload: signIn } : {}) } as unknown as AuthorizeParams
  let result: AuthResult
  try {
    result = await wallet.authorize((cached?.authToken ? { ...base, auth_token: cached.authToken } : base) as AuthorizeParams)
  } catch (error) {
    if (!cached?.authToken) throw error
    await save(null)
    result = await wallet.authorize(base)
  }
  await save({
    accounts: result.accounts.map((a) => ({ address: b58(toUint8Array(a.address)), label: a.label })),
    authToken: result.auth_token,
    chain,
    capabilities: {},
  } as unknown as StoredAuthorization)
  return result
}

export const MwaWallet = {
  async configure(next: { chain: string; identity: DappIdentity }) {
    config = next
  },
  async restore() {
    return load()
  },
  async connect() {
    await transact((wallet) => authorize(wallet))
    return (await load())!
  },
  async disconnect() {
    await save(null)
  },
  async signIn(payload?: SeekerSignInPayload): Promise<SeekerSignInResult> {
    const result = await transact((wallet) => authorize(wallet, payload))
    const signed = result.sign_in_result
    if (!signed) throw new Error('The wallet did not return a sign-in result')
    const publicKey = toUint8Array(signed.address)
    return {
      address: b58(publicKey),
      publicKey,
      signedMessage: toUint8Array(signed.signed_message),
      signature: toUint8Array(signed.signature),
    }
  },
  async signMessages(addresses: string[], payloads: Uint8Array[]) {
    return transact(async (wallet) => {
      await authorize(wallet)
      const { signed_payloads } = await wallet.signMessages({
        addresses: addresses.map((a) => fromUint8Array(fromB58(a))),
        payloads: payloads.map((p) => fromUint8Array(p)),
      })
      return signed_payloads.map((p) => toUint8Array(p))
    })
  },
  async signTransactions(payloads: Uint8Array[]) {
    return transact(async (wallet) => {
      await authorize(wallet)
      const { signed_payloads } = await wallet.signTransactions({ payloads: payloads.map((p) => fromUint8Array(p)) })
      return signed_payloads.map((p) => toUint8Array(p))
    })
  },
  async signAndSendTransactions(payloads: Uint8Array[]) {
    return transact(async (wallet) => {
      await authorize(wallet)
      const { signatures } = await wallet.signAndSendTransactions({ payloads: payloads.map((p) => fromUint8Array(p)) })
      return signatures.map((s) => toUint8Array(s))
    })
  },
}
