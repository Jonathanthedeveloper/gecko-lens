import {
  DappIdentity,
  SeekerConnect,
  SeekerSignInPayload,
  SeekerSignInResult,
  StoredAuthorization,
} from '@solana-mobile/seeker-connect-react-native'
import { fromUint8Array } from 'js-base64'
import {
  Address,
  Base64EncodedWireTransaction,
  appendTransactionMessageInstructions,
  compileTransaction,
  createTransactionMessage,
  getBase58Decoder,
  getTransactionEncoder,
  Instruction,
  pipe,
  setTransactionMessageFeePayer,
  setTransactionMessageLifetimeUsingBlockhash,
} from '@solana/kit'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Client, createDefaultClient, SolanaCluster } from '@wallet-ui/react-native-kit'
import { createContext, PropsWithChildren, useContext, useMemo } from 'react'
import { Platform } from 'react-native'
import { whenActive } from '@/lib/api'
import { MwaWallet } from '@/lib/mwa-wallet'

// Seeker Connect targets the Seeker's own wallet. Elsewhere use plain MWA (one session per request),
// which every MWA wallet (Phantom, Solflare, Jupiter, Fake Wallet) accepts.
const IS_SEEKER = Platform.OS === 'android' && (Platform.constants as { Model?: string }).Model === 'Seeker'
const Backend = (IS_SEEKER ? SeekerConnect : MwaWallet) as unknown as typeof SeekerConnect

export interface SeekerWalletAccount {
  address: Address
  label: string
}

export interface SeekerWalletContextValue {
  account?: SeekerWalletAccount
  chain: string
  client: Client
  connect: () => Promise<SeekerWalletAccount>
  disconnect: () => Promise<void>
  identity: DappIdentity
  sendTransactions: (instructions: Instruction[]) => Promise<string>
  /** Sign (but don't send) a serialized transaction, e.g. a Jupiter swap that Jupiter lands itself. */
  signTransaction: (transaction: Uint8Array) => Promise<Uint8Array>
  /** Sign and send a serialized transaction (e.g. a Jupiter swap); returns the base58 signature. */
  signAndSendTransaction: (transaction: Uint8Array) => Promise<string>
  signIn: (payload?: SeekerSignInPayload) => Promise<SeekerSignInResult>
  signMessages: (message: Uint8Array) => Promise<Uint8Array>
}

const SeekerWalletContext = createContext<SeekerWalletContextValue>({} as SeekerWalletContextValue)

export function useSeekerWallet() {
  return useContext(SeekerWalletContext)
}

export function SeekerWalletProvider({
  children,
  cluster,
  identity,
}: PropsWithChildren<{ cluster: SolanaCluster; identity: DappIdentity }>) {
  const chain = cluster.id
  const queryClient = useQueryClient()
  const queryKey = useMemo(() => ['seeker-authorization', chain], [chain])
  const { data: authorization } = useQuery({
    queryKey,
    queryFn: async () => {
      await Backend.configure({ chain, identity })
      const restored = await Backend.restore()
      return restored?.chain === chain ? restored : null
    },
  })
  const client = useMemo(() => createDefaultClient(cluster), [cluster])

  const value = useMemo<SeekerWalletContextValue>(() => {
    const account = toAccount(authorization)

    async function seeker() {
      await Backend.configure({ chain, identity })
      return Backend
    }

    async function setAuthorization(next: StoredAuthorization | null) {
      await queryClient.cancelQueries({ queryKey })
      queryClient.setQueryData(queryKey, next)
    }

    function connected() {
      if (!account) throw new Error('Connect a wallet first')
      return account
    }

    return {
      account,
      chain,
      client,
      async connect() {
        const next = await (await seeker()).connect()
        await setAuthorization(next)
        return toAccount(next)!
      },
      async disconnect() {
        await (await seeker()).disconnect()
        await setAuthorization(null)
      },
      identity,
      async sendTransactions(instructions) {
        const { address } = connected()
        const { value: latestBlockhash } = await client.rpc.getLatestBlockhash().send()
        const transaction = pipe(
          createTransactionMessage({ version: 0 }),
          (message) => setTransactionMessageFeePayer(address, message),
          (message) => setTransactionMessageLifetimeUsingBlockhash(latestBlockhash, message),
          (message) => appendTransactionMessageInstructions(instructions, message),
          compileTransaction,
        )
        const payload = new Uint8Array(getTransactionEncoder().encode(transaction))
        const [signature] = await (await seeker()).signAndSendTransactions([payload])
        return getBase58Decoder().decode(signature)
      },
      async signTransaction(transaction) {
        connected()
        const [signed] = await (await seeker()).signTransactions([transaction])
        return signed
      },
      async signAndSendTransaction(transaction) {
        connected()
        if (!IS_SEEKER) {
          // Plain MWA: the wallet only signs (quick), the app broadcasts. Wallets that also send keep the
          // session open while they submit, and the session can be cancelled before the answer arrives.
          const [signed] = await (await seeker()).signTransactions([transaction])
          const wire = fromUint8Array(signed) as Base64EncodedWireTransaction
          await whenActive(60_000) // wallets often stay in front until Back; background apps may have no network
          return await client.rpc.sendTransaction(wire, { encoding: 'base64', skipPreflight: true, maxRetries: 5n }).send()
        }
        const [signature] = await (await seeker()).signAndSendTransactions([transaction])
        return getBase58Decoder().decode(signature)
      },
      async signIn(payload) {
        const client = await seeker()
        const result = await client.signIn(payload)
        await setAuthorization(await client.restore())
        return result
      },
      async signMessages(message) {
        const { address } = connected()
        const [signed] = await (await seeker()).signMessages([address], [message])
        return signed
      },
    }
  }, [authorization, chain, client, identity, queryClient, queryKey])

  return <SeekerWalletContext.Provider value={value}>{children}</SeekerWalletContext.Provider>
}

function toAccount(authorization: StoredAuthorization | null | undefined): SeekerWalletAccount | undefined {
  const account = authorization?.accounts[0]
  return account ? { address: account.address as Address, label: account.label ?? account.address } : undefined
}
