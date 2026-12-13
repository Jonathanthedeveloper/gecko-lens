// Privacy policy and terms, served by the worker so the dApp Store listing has stable URLs.
// They share the landing page's look: /styles.css and /legal.css are static files in ./public.
const UPDATED = '13 December 2026'
const CONTACT = 'hello@jonathanamobi.com'

type Glance = { icon: string; title: string; text: string }
type Section = { id: string; title: string; body: string }

const ICONS: Record<string, string> = {
  shield: '<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.3 7.5 9.5 4.3-1.2 7.5-4.9 7.5-9.5V6z"/><path d="m8.8 12 2.2 2.2 4.4-4.6"/>',
  phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>',
  user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/><path d="m4 4 16 16"/>',
  alert: '<path d="M12 3.5 2.8 19.5h18.4z"/><path d="M12 10v4.2M12 17h.01"/>',
  wallet: '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M16 14.5h1.5"/>',
  scale: '<path d="M12 4v16M7 20h10M5 8h14"/><path d="m5 8-2.5 6a3 3 0 0 0 5 0zM19 8l-2.5 6a3 3 0 0 0 5 0z"/>',
}
const icon = (name: string) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`

const page = (opts: { title: string; lede: string; glance: Glance[]; sections: Section[] }) => {
  const sections = [...opts.sections, { id: 'contact', title: 'Contact', body: `<p>Questions or requests: <a href="mailto:${CONTACT}">${CONTACT}</a>.</p>` }]
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${opts.title} · Gecko Lens</title>
<meta name="description" content="${opts.lede}">
<meta name="theme-color" content="#080d0a">
<link rel="icon" type="image/png" href="/favicon.png">
<link rel="preload" href="/fonts/SpaceGrotesk_700Bold.ttf" as="font" type="font/ttf" crossorigin>
<link rel="stylesheet" href="/styles.css">
<link rel="stylesheet" href="/legal.css">
<script src="/buttons.js" defer></script>
</head><body class="legal">
<header class="nav scrolled">
  <div class="wrap nav-inner">
    <a class="brand" href="/" aria-label="Gecko Lens home"><img src="/img/mark.svg" alt="" width="32" height="32"><span>Gecko Lens</span></a>
    <nav class="nav-links" aria-label="Legal">
      <a href="/privacy"${opts.title.startsWith('Privacy') ? ' aria-current="page"' : ''}>Privacy</a>
      <a href="/terms"${opts.title.startsWith('Terms') ? ' aria-current="page"' : ''}>Terms</a>
    </nav>
    <a class="btn btn-small" href="/#get">Get the app</a>
  </div>
  <div class="read-progress" aria-hidden="true"></div>
</header>
<main>
  <section class="legal-hero">
    <div class="wrap">
      <h1>${opts.title}</h1>
      <p class="legal-lede">${opts.lede}</p>
      <p class="updated">Last updated ${UPDATED}</p>
      <ul class="glance">
        ${opts.glance.map((g) => `<li><span class="g-ic">${icon(g.icon)}</span><div><b>${g.title}</b><span>${g.text}</span></div></li>`).join('\n        ')}
      </ul>
    </div>
  </section>
  <div class="wrap legal-grid">
    <aside class="toc" aria-label="On this page">
      <p>On this page</p>
      <ol>${sections.map((s) => `<li><a href="#${s.id}">${s.title}</a></li>`).join('')}</ol>
    </aside>
    <article class="prose">
      ${sections.map((s) => `<section id="${s.id}"><h2>${s.title}</h2>${s.body}</section>`).join('\n      ')}
    </article>
  </div>
</main>
<footer class="foot">
  <div class="wrap foot-inner">
    <a class="brand" href="/"><img src="/img/mark.svg" alt="" width="28" height="28"><span>Gecko Lens</span></a>
    <nav aria-label="Legal"><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="mailto:${CONTACT}">Contact</a></nav>
    <p>On-chain data by <a href="https://www.geckoterminal.com" rel="noopener">GeckoTerminal</a> · Powered by <a href="https://www.coingecko.com/en/api" rel="noopener">CoinGecko API</a>. Not financial advice.</p>
  </div>
</footer>
<script>
  // Highlight the section being read in the contents list.
  ;(() => {
    const links = new Map([...document.querySelectorAll('.toc a')].map((a) => [a.getAttribute('href').slice(1), a]))
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) {
        for (const a of links.values()) a.removeAttribute('aria-current')
        links.get(e.target.id)?.setAttribute('aria-current', 'true')
      }
    }, { rootMargin: '-20% 0px -70% 0px' })
    for (const s of document.querySelectorAll('.prose section')) io.observe(s)
  })()
</script>
</body></html>`
}

export const PRIVACY_HTML = page({
  title: 'Privacy policy',
  lede: 'Gecko Lens is a rug-risk checker for Solana tokens. It has no accounts, no ads and no analytics, and it keeps as little as it can.',
  glance: [
    { icon: 'user', title: 'No account', text: 'No sign-up, no email, no profile.' },
    { icon: 'phone', title: 'Stays on your phone', text: 'Watchlist, history and screenshots never leave it.' },
    { icon: 'shield', title: 'Keys stay in your wallet', text: 'We never see or hold private keys.' },
  ],
  sections: [
    {
      id: 'on-device',
      title: 'What stays on your phone',
      body: `<ul>
<li>Your watchlist, recent scans, alert settings and preferences are stored only on your device.</li>
<li>Screenshots you share are read on the device with on-device text recognition. The image never leaves your phone.</li>
</ul>`,
    },
    {
      id: 'server',
      title: 'What is sent to our server',
      body: `<ul>
<li>Token addresses and short search terms found in what you share, so we can look them up.</li>
<li>Links to X posts you share, so we can fetch the public post text from X.</li>
<li>Your public wallet address when you check Seeker perks, view your wallet's health or make a purchase, plus the signed sign-in message for the perks check.</li>
</ul>
<p>The server forwards these to CoinGecko (market and on-chain data), Jupiter (purchase prices and transactions), X (public post text) and a Solana RPC provider. It keeps short-lived caches of their answers, not of who asked.</p>
<p>Our host, Cloudflare, sees your IP address. We use it only to rate-limit requests.</p>`,
    },
    {
      id: 'wallet',
      title: 'Wallet',
      body: `<p>Gecko Lens never sees your private keys. Transactions are signed in your own wallet app through Mobile Wallet Adapter or Seeker Connect.</p>`,
    },
    {
      id: 'notifications',
      title: 'Notifications',
      body: `<p>Alerts are checked by the app in the background on your phone. Nothing is pushed from our server.</p>`,
    },
    {
      id: 'changes',
      title: 'Changes',
      body: `<p>If this policy changes, the date at the top changes with it.</p>`,
    },
  ],
})

export const TERMS_HTML = page({
  title: 'Terms of use',
  lede: 'The short version: Gecko Lens gives a second opinion, not financial advice. You stay in control of your wallet and every trade you make.',
  glance: [
    { icon: 'alert', title: 'Not financial advice', text: 'Verdicts are automated and can be wrong.' },
    { icon: 'wallet', title: 'Non-custodial', text: 'Your wallet signs; we never hold funds.' },
    { icon: 'scale', title: 'Your call', text: 'Only risk what you can afford to lose.' },
  ],
  sections: [
    {
      id: 'advice',
      title: 'Not financial advice',
      body: `<p>Verdicts ("Avoid", "Caution", "Looks OK") are automated summaries of public on-chain and market data from CoinGecko. They can be wrong, late or incomplete. A token that looks OK can still lose all its value. Do your own research and only risk what you can afford to lose.</p>`,
    },
    {
      id: 'purchases',
      title: 'Purchases',
      body: `<p>Purchases are routed through Jupiter for the best price and signed in your own wallet. Gecko Lens does not hold funds, does not custody assets and cannot reverse a transaction.</p><p>Prices move: the amount you receive can differ from the quote within the price protection you set.</p>`,
    },
    {
      id: 'data',
      title: 'Data',
      body: `<p>Market and on-chain data is provided by CoinGecko. Purchase routing is provided by Jupiter. We do not guarantee their availability or accuracy.</p>`,
    },
    {
      id: 'use',
      title: 'Use',
      body: `<p>Do not use Gecko Lens to break the law or to overload the service. We may rate-limit or block abusive traffic.</p>`,
    },
    {
      id: 'warranty',
      title: 'No warranty',
      body: `<p>Gecko Lens is provided as is, without warranties of any kind. To the extent the law allows, we are not liable for losses from using it or from trades you make.</p>`,
    },
  ],
})

export const html = (body: string, status = 200, cacheControl = 'public, max-age=3600') =>
  new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': cacheControl } })
