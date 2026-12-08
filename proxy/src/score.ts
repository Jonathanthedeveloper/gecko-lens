// Turns normalised CoinGecko onchain signals into a plain-language verdict.
// Pure: no I/O, so it is unit-tested in score.test.ts and easy to tune.

export type Level = 'red' | 'amber' | 'green' | 'unknown'
export type Verdict = 'avoid' | 'caution' | 'ok'

export interface Signals {
  mintAuthority: string | null // "no" when revoked
  freezeAuthority: string | null
  isHoneypot: boolean | null
  top10Pct: number | null // % of supply held by top 10 wallets
  holderCount: number | null
  largestHolderPct: number | null // largest non-pool wallet, Analyst only
  devHoldingPct: number | null
  gtScore: number | null
  launchpadGraduated: boolean | null // null = not a launchpad token
  liquidityUsd: number | null
  fdvUsd: number | null
  poolAgeHours: number | null
  h1Buys: number | null
  h1Sells: number | null
  h1BuyVolumeUsd: number | null
  h1SellVolumeUsd: number | null
  priceChangeH1Pct: number | null
  holderChange7dPct: number | null // Analyst only
}

export interface Reason {
  id: string
  level: Level
  title: string
  detail: string
}

export interface ScoreResult {
  verdict: Verdict
  score: number
  hardFail: boolean
  reasons: Reason[]
}

export const THRESHOLDS = {
  // Top 10 often includes exchange and LP wallets, so these are deliberately loose.
  top10: { red: 60, amber: 45 },
  minHolders: 100,
  largestHolder: { red: 15, amber: 5 },
  devHolding: { red: 10, amber: 3 },
  gtScore: { red: 25, amber: 50 },
  liquidityUsd: { red: 10_000, amber: 50_000 },
  liquidityToFdv: { amber: 0.005 },
  poolAgeHours: { red: 24, amber: 24 * 7 },
  sellRatio: { red: 2, amber: 1.3 },
  priceDropH1: { red: -20 },
  holderDrop7d: { red: -10, amber: -3 },
  penalty: { red: 25, amber: 10 },
  // Three ambers (70) is CAUTION; two (80) is still OK.
  verdict: { ok: 75, caution: 40 },
} as const

const T = THRESHOLDS

function usd(n: number): string {
  if (n >= 1_000_000_000) return `$${(n / 1_000_000_000).toFixed(1)}B`
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `$${(n / 1_000).toFixed(1)}k`
  return `$${n.toFixed(0)}`
}

function pct(n: number): string {
  return `${n >= 10 || n === 0 ? n.toFixed(0) : n.toFixed(1)}%`
}

const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'}`

function age(hours: number): string {
  if (hours < 1) return plural(Math.max(1, Math.round(hours * 60)), 'minute')
  if (hours < 48) return plural(Math.round(hours), 'hour')
  return plural(Math.round(hours / 24), 'day')
}

export function scoreSignals(s: Signals): ScoreResult {
  const reasons: Reason[] = []
  let hardFail = false
  const add = (r: Reason) => reasons.push(r)

  // Authorities and honeypot: any of these alone means AVOID.
  if (s.mintAuthority == null) {
    add({ id: 'mint', level: 'unknown', title: 'Mint authority unknown', detail: 'No data on whether more tokens can be created.' })
  } else if (s.mintAuthority !== 'no') {
    hardFail = true
    add({ id: 'mint', level: 'red', title: 'Dev can mint more tokens', detail: 'Mint authority is still enabled, so supply can be inflated at any time.' })
  } else {
    add({ id: 'mint', level: 'green', title: 'Supply is fixed', detail: 'Mint authority is revoked: nobody can create more tokens.' })
  }

  if (s.freezeAuthority == null) {
    add({ id: 'freeze', level: 'unknown', title: 'Freeze authority unknown', detail: 'No data on whether wallets can be frozen.' })
  } else if (s.freezeAuthority !== 'no') {
    hardFail = true
    add({ id: 'freeze', level: 'red', title: 'Dev can freeze your tokens', detail: 'Freeze authority is enabled, so your wallet could be blocked from selling.' })
  } else {
    add({ id: 'freeze', level: 'green', title: 'Tokens can’t be frozen', detail: 'Freeze authority is revoked.' })
  }

  if (s.isHoneypot === true) {
    hardFail = true
    add({ id: 'honeypot', level: 'red', title: 'Flagged as a honeypot', detail: 'Buyers may not be able to sell this token.' })
  }

  // Liquidity
  if (s.liquidityUsd == null) {
    add({ id: 'liquidity', level: 'unknown', title: 'Liquidity unknown', detail: 'No active pools found.' })
  } else if (s.liquidityUsd < T.liquidityUsd.red) {
    add({ id: 'liquidity', level: 'red', title: `Only ${usd(s.liquidityUsd)} liquidity`, detail: 'Very thin pools: a small sell moves the price a lot and you may not get out.' })
  } else if (s.liquidityUsd < T.liquidityUsd.amber) {
    add({ id: 'liquidity', level: 'amber', title: `Low liquidity (${usd(s.liquidityUsd)})`, detail: 'Expect big price impact on larger trades.' })
  } else if (s.fdvUsd && s.liquidityUsd / s.fdvUsd < T.liquidityToFdv.amber) {
    add({ id: 'liquidity', level: 'amber', title: `Liquidity is thin for its size`, detail: `${usd(s.liquidityUsd)} of liquidity behind a ${usd(s.fdvUsd)} valuation.` })
  } else {
    add({ id: 'liquidity', level: 'green', title: `${usd(s.liquidityUsd)} liquidity`, detail: 'Enough depth for normal-sized trades.' })
  }

  // Pool age
  if (s.poolAgeHours == null) {
    add({ id: 'age', level: 'unknown', title: 'Pool age unknown', detail: 'Could not tell when trading started.' })
  } else if (s.poolAgeHours < T.poolAgeHours.red) {
    add({ id: 'age', level: 'red', title: `Trading started ${age(s.poolAgeHours)} ago`, detail: 'Most rugs happen in the first day.' })
  } else if (s.poolAgeHours < T.poolAgeHours.amber) {
    add({ id: 'age', level: 'amber', title: `Only ${age(s.poolAgeHours)} old`, detail: 'Young token with little track record.' })
  } else {
    add({ id: 'age', level: 'green', title: `Trading for ${age(s.poolAgeHours)}`, detail: 'Has survived past the launch window.' })
  }

  // Holder concentration
  if (s.top10Pct == null) {
    add({ id: 'holders', level: 'unknown', title: 'Holder split unknown', detail: 'Not enough holder data yet.' })
  } else if (s.top10Pct > T.top10.red || (s.holderCount != null && s.holderCount < T.minHolders)) {
    add({
      id: 'holders',
      level: 'red',
      title: `Top 10 wallets hold ${pct(s.top10Pct)}`,
      detail: s.holderCount != null ? `Only ${s.holderCount.toLocaleString('en-US')} holders. A few wallets can dump on everyone else.` : 'A few wallets can dump on everyone else.',
    })
  } else if (s.top10Pct > T.top10.amber) {
    add({ id: 'holders', level: 'amber', title: `Top 10 wallets hold ${pct(s.top10Pct)}`, detail: 'Fairly concentrated supply.' })
  } else {
    add({
      id: 'holders',
      level: 'green',
      title: `Well spread: top 10 hold ${pct(s.top10Pct)}`,
      detail: s.holderCount != null ? `${s.holderCount.toLocaleString('en-US')} holders.` : 'Supply is widely distributed.',
    })
  }

  if (s.largestHolderPct != null) {
    if (s.largestHolderPct > T.largestHolder.red) {
      add({ id: 'whale', level: 'red', title: `One wallet holds ${pct(s.largestHolderPct)}`, detail: 'A single wallet can crash the price.' })
    } else if (s.largestHolderPct > T.largestHolder.amber) {
      add({ id: 'whale', level: 'amber', title: `Largest wallet holds ${pct(s.largestHolderPct)}`, detail: 'Watch that whale.' })
    }
  }

  if (s.devHoldingPct != null) {
    if (s.devHoldingPct > T.devHolding.red) {
      add({ id: 'dev', level: 'red', title: `Dev still holds ${pct(s.devHoldingPct)}`, detail: 'The creator can sell a large bag at any time.' })
    } else if (s.devHoldingPct > T.devHolding.amber) {
      add({ id: 'dev', level: 'amber', title: `Dev holds ${pct(s.devHoldingPct)}`, detail: 'Creator still has a meaningful bag.' })
    }
  }

  // Sell pressure over the last hour
  const sellRatio = ratio(s.h1SellVolumeUsd, s.h1BuyVolumeUsd) ?? ratio(s.h1Sells, s.h1Buys)
  if (sellRatio != null) {
    const dropping = s.priceChangeH1Pct != null && s.priceChangeH1Pct <= T.priceDropH1.red
    if (sellRatio >= T.sellRatio.red && dropping) {
      add({ id: 'sells', level: 'red', title: `Heavy selling: ${sellRatio.toFixed(1)}× more sold than bought`, detail: `Price ${s.priceChangeH1Pct!.toFixed(0)}% in the last hour.` })
    } else if (sellRatio >= T.sellRatio.amber) {
      add({ id: 'sells', level: 'amber', title: `Sellers outweigh buyers ${sellRatio.toFixed(1)}×`, detail: 'More selling than buying in the last hour.' })
    } else {
      add({ id: 'sells', level: 'green', title: 'No unusual selling', detail: 'Buying and selling are balanced over the last hour.' })
    }
  }

  if (s.holderChange7dPct != null) {
    if (s.holderChange7dPct <= T.holderDrop7d.red) {
      add({ id: 'holder-trend', level: 'red', title: `Holders down ${pct(-s.holderChange7dPct)} this week`, detail: 'People are leaving.' })
    } else if (s.holderChange7dPct <= T.holderDrop7d.amber) {
      add({ id: 'holder-trend', level: 'amber', title: `Holders down ${pct(-s.holderChange7dPct)} this week`, detail: 'Slowly losing holders.' })
    } else if (s.holderChange7dPct > 3) {
      add({ id: 'holder-trend', level: 'green', title: `Holders up ${pct(s.holderChange7dPct)} this week`, detail: 'Growing community.' })
    }
  }

  if (s.gtScore != null) {
    if (s.gtScore < T.gtScore.red) {
      add({ id: 'gt', level: 'red', title: `Low trust score (${Math.round(s.gtScore)}/100)`, detail: 'GeckoTerminal’s score for info, holders, pool and trading quality.' })
    } else if (s.gtScore < T.gtScore.amber) {
      add({ id: 'gt', level: 'amber', title: `Average trust score (${Math.round(s.gtScore)}/100)`, detail: 'GeckoTerminal’s score for info, holders, pool and trading quality.' })
    }
  }
  if (s.launchpadGraduated === false) {
    add({ id: 'launchpad', level: 'amber', title: 'Still on the launchpad', detail: 'Hasn’t graduated to an open DEX pool yet.' })
  }

  let score = 100
  for (const r of reasons) {
    if (r.level === 'red') score -= T.penalty.red
    if (r.level === 'amber') score -= T.penalty.amber
  }
  score = Math.max(0, Math.min(100, score))
  const verdict: Verdict = hardFail || score < T.verdict.caution ? 'avoid' : score < T.verdict.ok ? 'caution' : 'ok'

  const order: Record<Level, number> = { red: 0, amber: 1, unknown: 2, green: 3 }
  reasons.sort((a, b) => order[a.level] - order[b.level])
  return { verdict, score: hardFail ? Math.min(score, 20) : score, hardFail, reasons }
}

function ratio(sells: number | null, buys: number | null): number | null {
  if (sells == null || buys == null) return null
  if (buys + sells === 0) return null
  if (buys === 0) return sells > 0 ? 99 : null
  return sells / buys
}
