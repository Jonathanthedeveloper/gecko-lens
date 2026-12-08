// Shapes returned by the Gecko Lens proxy (../../proxy/src). Keep in sync.
export interface SeekerStatus {
  address: string
  genesis: { holds: boolean; mint?: string; memberNumber?: string }
  skr: { balance: number }
  perks: string[]
}
