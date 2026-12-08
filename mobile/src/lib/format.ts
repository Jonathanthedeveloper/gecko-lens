export function usd(n: number | null | undefined): string {
  if (n == null) return '—'
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`
  if (n >= 1e3) return `$${(n / 1e3).toFixed(1)}k`
  if (n >= 1) return `$${n.toFixed(2)}`
  if (n === 0) return '$0'
  // Tiny memecoin prices: keep 4 significant digits.
  return `$${n.toPrecision(4)}`
}

/** A dollar value (not a price): cents below $1 ("$0.75"), compact above like `usd`. */
export function money(n: number | null | undefined): string {
  if (n == null) return '—'
  return n < 1 ? `$${n.toFixed(2)}` : usd(n)
}

export function pct(n: number | null | undefined): string {
  if (n == null) return '—'
  return `${n > 0 ? '+' : ''}${n.toFixed(Math.abs(n) >= 10 ? 0 : 1)}%`
}

export function age(hours: number | null | undefined): string {
  if (hours == null) return '—'
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))}m`
  if (hours < 48) return `${Math.round(hours)}h`
  if (hours < 24 * 60) return `${Math.round(hours / 24)}d`
  return `${Math.round(hours / 24 / 30)}mo`
}

export function short(address: string): string {
  return `${address.slice(0, 4)}…${address.slice(-4)}`
}
