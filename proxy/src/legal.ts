// Privacy policy and terms, served by the worker so the dApp Store listing has stable URLs.
const UPDATED = '8 December 2026'

const page = (title: string, body: string) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} · Gecko Lens</title>
<style>
:root{color-scheme:light dark;--bg:#f4f6f0;--fg:#0c1410;--muted:#5b6b5f;--accent:#3d8b1f}
@media(prefers-color-scheme:dark){:root{--bg:#090e0b;--fg:#eaf2e4;--muted:#8a9a8e;--accent:#b4f03c}}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.6 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
main{max-width:680px;margin:0 auto;padding:40px 20px 64px}
h1{font-size:28px;margin:0 0 4px}h2{font-size:18px;margin:28px 0 6px}
p,li{color:var(--fg)}small,.muted{color:var(--muted)}a{color:var(--accent)}
</style></head><body><main>
<p class="muted"><a href="/privacy">Privacy</a> · <a href="/terms">Terms</a></p>
<h1>${title}</h1><p class="muted">Last updated ${UPDATED}</p>
${body}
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

export const html = (body: string) =>
  new Response(body, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=3600' } })
