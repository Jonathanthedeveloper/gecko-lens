// Pure amount maths for selling; no React Native imports so it can be unit tested.

/** Raw token amount for `pct` percent of a balance; 100% sells everything, with no rounding dust left. */
export function sellAmount(rawBalance: string, pct: number): string {
  const raw = BigInt(rawBalance)
  return pct >= 100 ? raw.toString() : ((raw * BigInt(Math.round(pct))) / 100n).toString()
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
