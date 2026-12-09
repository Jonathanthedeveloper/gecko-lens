// Landing page, privacy policy and terms, served by the worker so the dApp Store listing has stable URLs.
const UPDATED = '9 December 2026'
const CONTACT = 'hello@jonathanamobi.com'

const page = (title: string, body: string) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} · Gecko Lens</title>
<style>
:root{color-scheme:light dark;--bg:#f5f5f6;--fg:#111113;--muted:#64646c;--accent:#3d8b1f}
@media(prefers-color-scheme:dark){:root{--bg:#0a0a0b;--fg:#f2f2f3;--muted:#8e8e96;--accent:#b4f03c}}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.6 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
main{max-width:680px;margin:0 auto;padding:40px 20px 64px}
h1{font-size:28px;margin:0 0 4px}h2{font-size:18px;margin:28px 0 6px}
p,li{color:var(--fg)}small,.muted{color:var(--muted)}a{color:var(--accent)}
</style></head><body><main>
<p class="muted"><a href="/">Gecko Lens</a> · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a></p>
<h1>${title}</h1><p class="muted">Last updated ${UPDATED}</p>
${body}
<h2>Contact</h2><p>Questions or requests: <a href="mailto:${CONTACT}">${CONTACT}</a></p>
</main></body></html>`

export const PRIVACY_HTML = page(
  'Privacy policy',
  `
<p>Gecko Lens is a rug-risk checker for Solana tokens. It has no accounts, no ads and no analytics.</p>

<h2>What stays on your phone</h2>
<ul>
<li>Your watchlist, recent scans, alert settings and preferences are stored only on your device.</li>
<li>Screenshots you share are read on the device with on-device text recognition. The image never leaves your phone.</li>
</ul>

<h2>What is sent to our server</h2>
<ul>
<li>Token addresses and short search terms found in what you share, so we can look them up.</li>
<li>Links to X posts you share, so we can fetch the public post text from X.</li>
<li>Your public wallet address when you check Seeker perks or make a purchase, plus the signed sign-in message for the perks check.</li>
</ul>
<p>The server forwards these to CoinGecko (market and on-chain data), Jupiter (purchase prices and transactions), X (public post text) and a Solana RPC provider. It keeps short-lived caches of their answers, not of who asked. Our host, Cloudflare, sees your IP address and we use it only to rate-limit requests.</p>

<h2>Wallet</h2>
<p>Gecko Lens never sees your private keys. Transactions are signed in your own wallet app through Mobile Wallet Adapter.</p>

<h2>Notifications</h2>
<p>Price alerts are checked by the app in the background on your phone. Nothing is pushed from our server.</p>

<h2>Changes</h2>
<p>If this policy changes, the date at the top changes with it.</p>
`,
)

export const TERMS_HTML = page(
  'Terms of use',
  `
<h2>Not financial advice</h2>
<p>Verdicts ("Avoid", "Caution", "Looks OK") are automated summaries of public on-chain and market data from CoinGecko. They can be wrong, late or incomplete. A token that looks OK can still lose all its value. Do your own research and only risk what you can afford to lose.</p>

<h2>Purchases</h2>
<p>Purchases are routed through Jupiter for the best price and signed in your own wallet. Gecko Lens does not hold funds, does not custody assets and cannot reverse a transaction. Prices move: the amount you receive can differ from the quote within the price protection you set.</p>

<h2>Data</h2>
<p>Market and on-chain data is provided by CoinGecko. Purchase routing is provided by Jupiter. We do not guarantee their availability or accuracy.</p>

<h2>Use</h2>
<p>Do not use Gecko Lens to break the law or to overload the service. We may rate-limit or block abusive traffic.</p>

<h2>No warranty</h2>
<p>Gecko Lens is provided as is, without warranties of any kind. To the extent the law allows, we are not liable for losses from using it or from trades you make.</p>
`,
)

export const LANDING_HTML = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Gecko Lens · Is it a rug?</title>
<meta name="description" content="Check any Solana token before you buy. Share a post, screenshot or address and get a plain-language rug verdict from CoinGecko on-chain data.">
<style>
:root{color-scheme:light dark;--bg:#f5f5f6;--fg:#111113;--muted:#64646c;--accent:#3d8b1f;--card:#fff}
@media(prefers-color-scheme:dark){:root{--bg:#0a0a0b;--fg:#f2f2f3;--muted:#8e8e96;--accent:#b4f03c;--card:#141416}}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.6 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
main{max-width:680px;margin:0 auto;padding:56px 20px 64px}
h1{font-size:40px;line-height:1.1;margin:0 0 8px}h2{font-size:18px;margin:0 0 4px}
.muted{color:var(--muted)}a{color:var(--accent)}
ul{list-style:none;padding:0;display:grid;gap:12px;margin:32px 0}
li{background:var(--card);border-radius:12px;padding:16px 18px}
</style></head><body><main>
<p class="muted">Gecko Lens · for Solana Seeker</p>
<h1>Is it a rug?</h1>
<p>Check any Solana token before you buy. Share a post from X or Telegram, a screenshot, or a contract address to Gecko Lens and get a plain-language verdict in seconds, built on CoinGecko on-chain data.</p>
<ul>
<li><h2>Instant verdicts</h2><span class="muted">Liquidity, holder concentration, mint and freeze authority, pool age and sell pressure, explained in plain words.</span></li>
<li><h2>Watchlist and alerts</h2><span class="muted">Hear when a watched token moves, its liquidity is pulled, or its verdict changes.</span></li>
<li><h2>Wallet health</h2><span class="muted">See which of your holdings carry red flags, and sell back to SOL.</span></li>
<li><h2>New-launch radar</h2><span class="muted">The newest Solana pools, each with a verdict as it appears.</span></li>
<li><h2>Purchase in one tap</h2><span class="muted">Best price via Jupiter, signed in your own wallet with Mobile Wallet Adapter. Gecko Lens never holds your funds.</span></li>
</ul>
<p class="muted">Available on the Solana dApp Store. Not financial advice.</p>
<p><a href="/privacy">Privacy policy</a> · <a href="/terms">Terms of use</a> · <a href="mailto:${CONTACT}">${CONTACT}</a></p>
<p class="muted">On-chain data by GeckoTerminal · Powered by CoinGecko API</p>
</main></body></html>`

export const html = (body: string) =>
  new Response(body, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=3600' } })
