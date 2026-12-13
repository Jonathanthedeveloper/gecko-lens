// Public verdict page (/t/:mint): what a shared Gecko Lens link opens, and what Telegram / X use for the link preview.
import type { ScanResult } from './coingecko'

export const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

const WORD = { avoid: 'AVOID', caution: 'CAUTION', ok: 'LOOKS OK' } as const
const COLOR = { avoid: '#e5484d', caution: '#f5a524', ok: '#3d8b1f' } as const
const DOT = { red: '#e5484d', amber: '#f5a524', green: '#3d8b1f', unknown: '#8e8e96' } as const

const usd = (n: number | null) =>
  n == null ? '—' : n >= 1e6 ? `$${(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `$${(n / 1e3).toFixed(1)}k` : `$${n.toFixed(0)}`

/** Top reasons first: red, then amber, then green. */
export function topReasons(scan: ScanResult, n = 3) {
  const rank = { red: 0, amber: 1, green: 2, unknown: 3 } as const
  return [...scan.reasons].sort((a, b) => rank[a.level] - rank[b.level]).slice(0, n)
}

export function sharePageHtml(scan: ScanResult, origin: string, now = new Date()): string {
  const word = WORD[scan.verdict]
  const sym = esc(scan.symbol.replace(/^\$/, ''))
  const reasons = topReasons(scan)
  const title = `$${sym}: ${word} · Gecko Lens`
  const description = reasons.length
    ? reasons.map((r) => r.title).join(' · ')
    : 'Plain-language rug-risk check for Solana tokens.'
  const url = `${origin}/t/${encodeURIComponent(scan.mint)}`
  const checked = now.toISOString().slice(0, 16).replace('T', ' ') + ' UTC'
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:title" content="${title}"><meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(url)}"><meta property="og:type" content="website"><meta property="og:site_name" content="Gecko Lens">
<meta name="twitter:card" content="summary"><meta name="twitter:title" content="${title}"><meta name="twitter:description" content="${esc(description)}">
<link rel="icon" href="/favicon.png">
<style>
:root{color-scheme:light dark;--bg:#f5f5f6;--card:#fff;--fg:#111113;--muted:#64646c;--line:#e4e4e7;--accent:#3d8b1f}
@media(prefers-color-scheme:dark){:root{--bg:#0a0a0b;--card:#151517;--fg:#f2f2f3;--muted:#8e8e96;--line:#27272a;--accent:#b4f03c}}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
main{max-width:520px;margin:0 auto;padding:28px 18px 56px}
.card{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:20px}
.badge{display:inline-block;color:#fff;font-weight:700;letter-spacing:.04em;border-radius:999px;padding:4px 14px;font-size:14px}
h1{font-size:26px;margin:12px 0 2px}.muted{color:var(--muted)}small{color:var(--muted)}
ul{list-style:none;padding:0;margin:16px 0 0}li{display:flex;gap:10px;padding:8px 0;border-top:1px solid var(--line)}
.dot{width:10px;height:10px;border-radius:50%;margin-top:7px;flex:none}
.stats{display:flex;gap:18px;margin-top:14px;flex-wrap:wrap}.stats b{display:block;font-size:17px}
.btn{display:block;text-align:center;text-decoration:none;font-weight:600;border-radius:12px;padding:13px;margin-top:12px}
.primary{background:var(--accent);color:#0a0a0b}.ghost{border:1px solid var(--line);color:var(--fg)}
</style></head><body><main>
<p class="muted" style="margin:0 0 14px"><a href="/" style="color:inherit;text-decoration:none"><b>Gecko Lens</b></a> · rug check for Solana tokens</p>
<div class="card">
<span class="badge" style="background:${COLOR[scan.verdict]}">${word}</span>
<h1>${esc(scan.name)} <span class="muted">$${sym}</span></h1>
<ul>${reasons
    .map((r) => `<li><span class="dot" style="background:${DOT[r.level]}"></span><div><b>${esc(r.title)}</b><br><small>${esc(r.detail)}</small></div></li>`)
    .join('')}</ul>
<div class="stats"><div><small>Liquidity</small><b>${usd(scan.liquidityUsd)}</b></div><div><small>Holders</small><b>${scan.holderCount ?? '—'}</b></div><div><small>FDV</small><b>${usd(scan.fdvUsd)}</b></div></div>
<a class="btn primary" href="geckolens://token/${encodeURIComponent(scan.mint)}">Open in Gecko Lens</a>
<a class="btn ghost" href="/">Get the app</a>
</div>
<p><small>Checked ${checked}. Verdicts change as the token changes: open the app for the live check. Automated signals can be wrong. Not financial advice. ${esc(scan.attribution.text)}.</small></p>
</main></body></html>`
}
