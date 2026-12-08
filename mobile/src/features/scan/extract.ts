// Finds Solana token addresses and $CASHTAGS in shared text (Telegram, X, links, OCR output).

const BASE58_RE = /[1-9A-HJ-NP-Za-km-z]{32,44}/g
const CASHTAG_RE = /\$([A-Za-z][A-Za-z0-9]{1,14})\b/g

// Well-known program and system addresses that show up in posts but are never what the user means.
const IGNORE = new Set([
  'So11111111111111111111111111111111111111112',
  '11111111111111111111111111111111',
  'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',
  'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb',
  'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL',
  'JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4',
])

// Cashtags that are almost always the quote currency, not the token being shilled.
const COMMON_QUOTES = new Set(['SOL', 'USDC', 'USDT', 'USD', 'BTC', 'ETH'])

export interface Extracted {
  addresses: string[]
  cashtags: string[]
}

/** OCR often breaks long addresses across lines or inserts spaces; join obvious fragments. */
export function normaliseOcr(lines: string[]): string {
  const joined = lines.join('\n')
  // Glue fragments like "7xKX...abc\nDEF...pump" when both halves are base58-only.
  return joined.replace(/([1-9A-HJ-NP-Za-km-z]{12,})\s*\n\s*([1-9A-HJ-NP-Za-km-z]{4,})/g, (m, a: string, b: string) =>
    a.length + b.length >= 32 && a.length + b.length <= 44 ? a + b : m,
  )
}

export function extractCandidates(input: string): Extracted {
  const text = input ?? ''
  const addresses: string[] = []
  for (const match of text.matchAll(BASE58_RE)) {
    const a = match[0]
    const start = match.index ?? 0
    const before = text[start - 1]
    const after = text[start + a.length]
    // Skip substrings of longer base58 runs (e.g. transaction signatures are 87-88 chars).
    if (before && /[1-9A-HJ-NP-Za-km-z]/.test(before)) continue
    if (after && /[1-9A-HJ-NP-Za-km-z]/.test(after)) continue
    if (IGNORE.has(a)) continue
    // Pure-letter words of this length are vanishingly unlikely to be addresses.
    if (!/[0-9]/.test(a) && !/pump$|bonk$/.test(a) && a.length < 40) continue
    if (!addresses.includes(a)) addresses.push(a)
  }
  const cashtags: string[] = []
  for (const match of text.matchAll(CASHTAG_RE)) {
    const tag = match[1].toUpperCase()
    if (COMMON_QUOTES.has(tag) || /^\d/.test(tag)) continue
    if (!cashtags.includes(tag)) cashtags.push(tag)
  }
  return { addresses: addresses.slice(0, 10), cashtags: cashtags.slice(0, 3) }
}
