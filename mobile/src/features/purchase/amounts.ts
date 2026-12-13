// Pure amount maths for buying and selling; no React Native imports so it can be unit tested.

/** Preset SOL buy sizes (the buy sheet's chips and the default-amount setting). */
export const BUY_AMOUNTS = [0.01, 0.05, 0.1, 0.25, 0.5]

/**
 * SOL held back when paying with SOL: network and priority fees plus rent for the new token account
 * (~0.002 SOL). Spending the whole balance makes the wallet reject the swap.
 */
export const SOL_FEE_RESERVE_RAW = 10_000_000n // 0.01 SOL

/** Least SOL worth having to pay fees when paying with another token. */
export const MIN_SOL_FOR_FEES_RAW = 3_000_000n // 0.003 SOL

/** What can actually be spent from a balance: all of a token, or SOL minus the fee reserve. */
export function payableRaw(rawBalance: string, isSol: boolean): string {
  const raw = BigInt(rawBalance)
  if (!isSol) return raw.toString()
  return raw > SOL_FEE_RESERVE_RAW ? (raw - SOL_FEE_RESERVE_RAW).toString() : '0'
}

/** True when `raw` is more than `maxRaw` (both raw base-unit strings). */
export function exceeds(raw: string, maxRaw: string): boolean {
  return BigInt(raw) > BigInt(maxRaw)
}

/** Exact human amount for an input field: raw "50000000", 9 decimals → "0.05". */
export function exactAmount(raw: string, decimals: number): string {
  const s = raw.padStart(decimals + 1, '0')
  const whole = s.slice(0, s.length - decimals) || '0'
  const frac = s.slice(s.length - decimals).replace(/0+$/, '')
  return frac ? `${whole}.${frac}` : whole
}

/** Dollar value of a raw amount, or null without a price. */
export function rawToUsd(raw: string, decimals: number, priceUsd: number | null): number | null {
  return priceUsd == null ? null : (Number(raw) / 10 ** decimals) * priceUsd
}

/** Raw token amount for `pct` percent of a balance; 100% sells everything, with no rounding dust left. */
export function sellAmount(rawBalance: string, pct: number): string {
  const raw = BigInt(rawBalance)
  return pct >= 100 ? raw.toString() : ((raw * BigInt(Math.round(pct))) / 100n).toString()
}

/** Raw base units for a human amount, e.g. `toRawAmount(0.05, 9)` → "50000000". Presets only (small numbers). */
export function toRawAmount(amount: number, decimals: number): string {
  return BigInt(Math.round(amount * 10 ** decimals)).toString()
}

/** Compact human amount from raw base units, for labels ("0.05", "12.5k", "0.000123"). */
export function formatTokenAmount(raw: string, decimals: number): string {
  const n = Number(raw) / 10 ** decimals
  if (!Number.isFinite(n)) return '?'
  if (n === 0) return '0'
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`
  if (n >= 1e3) return `${(n / 1e3).toFixed(2)}k`
  if (n >= 1) return n.toLocaleString('en-US', { maximumFractionDigits: 4 })
  const s = n.toFixed(6).replace(/0+$/, '').replace(/\.$/, '')
  return s === '0' ? n.toExponential(2) : s
}

/**
 * Parses a typed token amount ("1,5", ".25", "1000") into raw base units without float rounding.
 * Returns null when it isn't a positive amount, has more decimals than the token, or exceeds `maxRaw`.
 */
export function parseTokenAmount(text: string, decimals: number, maxRaw: string): string | null {
  const t = text.replace(',', '.').trim()
  if (!/^\d*\.?\d*$/.test(t) || !/\d/.test(t)) return null
  const [whole = '', frac = ''] = t.split('.')
  if (frac.length > decimals) return null
  const raw = BigInt((whole || '0') + frac.padEnd(decimals, '0'))
  if (raw <= 0n || raw > BigInt(maxRaw)) return null
  return raw.toString()
}
