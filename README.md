# Gecko Lens

**Share any Solana token post to Gecko Lens and get a plain-language rug-risk verdict in seconds, then buy in one tap with your mobile wallet.**

Built for the Long Tail hackathon, Seeker Mobile Apps track (CoinGecko API × Solana Mobile). Native Android app (Expo, started from `npx solana-mobile@latest create --template expo-kit-minimal`).

> 📦 **APK:** [Download gecko-lens-1.0.4.apk](https://r2.solanaappstore.com/a/7e2a3573570a6b3b91c71c3827576b58da609a0324f2648bcec77bb92bf71445.apk) (33 MB, signed release hosted by the Solana dApp Store; the filename is its SHA-256) · 🎬 **Demo video:** [Watch on YouTube](https://youtu.be/nNE1q-NhUUc) (2:23) · 🏪 **Live on the Solana dApp Store** (search "Gecko Lens" on a Seeker)

| Looks OK | Avoid | New-launch radar | One-tap buy |
|---|---|---|---|
| <img src="docs/screenshots/verdict-looks-ok.png" width="200"> | <img src="docs/screenshots/verdict-avoid.png" width="200"> | <img src="docs/screenshots/radar.png" width="200"> | <img src="docs/screenshots/buy.png" width="200"> |

## What it does

1. In Telegram, X or your gallery tap **Share → Gecko Lens** on a post, link or screenshot.
2. Gecko Lens finds the token address (on-device OCR for screenshots, link parsing, `$TICKER` search).
3. You get **AVOID / CAUTION / LOOKS OK** with the reasons in plain English: mint and freeze authority, liquidity, pool age, holder concentration, the largest wallet, sell pressure, holder trend and trust score, plus a 24h chart.
4. **Buy** in one tap, paying with SOL or **any token your wallet holds**: a Jupiter route signed in your own wallet via Mobile Wallet Adapter / Seeker Connect.
5. **Watch** tokens with live prices and get **price alerts** (background check about every 15 min). A **home-screen widget** shows your top 3 watched tokens with verdict and price; tap one to open it. **Sign in with Solana** to unlock Seeker Genesis Token and SKR perks.
6. Light and dark theme, onboarding, settings for default buy size and slippage.

## Repo layout

| Path | What |
|---|---|
| `mobile/` | Expo / React Native app (Uniwind + HeroUI Native, Seeker Connect, MWA) |
| `proxy/` | Cloudflare Worker that holds the CoinGecko and Jupiter keys (official SDKs), scores tokens, builds swaps and verifies Seeker perks |

The app uses feature folders: `mobile/src/{app,components,features,hooks,lib,stores}`, with `features/<name>/{types.ts,hooks.ts,components/}` (scan, token, swap, watchlist, seeker, alerts, widget) and zustand + MMKV stores in `stores/`.

## Setup

### Proxy (Cloudflare Worker)
```bash
cd proxy
npm install
cp .dev.vars.example .dev.vars   # add your CoinGecko key here (never commit it)
npm run dev                      # http://localhost:8787
npm test                         # verdict scoring tests
```
Deploy: `npx wrangler login`, then `npx wrangler secret put COINGECKO_API_KEY`, `npx wrangler secret put NONCE_SECRET`, then `npm run deploy`. Set `COINGECKO_PLAN = "pro"` in `wrangler.toml` for an Analyst key.

### App
```bash
cd mobile
npm install
cp .env.example .env             # EXPO_PUBLIC_API_URL = your Worker URL (local: http://localhost:8787 + `adb reverse tcp:8787 tcp:8787`)
npm run android                  # dev build on a device/emulator (Expo Go is not supported)
npm test
```
To test the wallet flow on an emulator, install **Fake Wallet** from the [Mobile Wallet Adapter releases](https://github.com/solana-mobile/mobile-wallet-adapter/releases).

APK: `eas build -p android --profile preview` (or add `--local`).

**dApp Store release APK** (signed locally with the release keystore, never the debug key). Create a keystore **outside the repo** and point a git-ignored `mobile/credentials.json` at it (`android.keystore.keystorePath`, `keystorePassword`, `keyAlias: gecko-lens`, `keyPassword`). Bump `version` and `android.versionCode` in `app.json`, then:
```bash
eas build --local --platform android --profile dapp-store --output gecko-lens.apk
```
The `dapp-store` profile in `eas.json` bakes in the live Worker URL and builds arm64-v8a only. Check the result with `apksigner verify --print-certs` before uploading, and upload the file itself to the publisher portal (an APK pulled from a URL can be stored as `.bin` and fail review). Store assets: `mobile/assets/brand/icon-512.png`, `banner-1200x600.png`. Privacy policy and terms are served by the Worker at `/privacy` and `/terms`.

## How CoinGecko API is used

All calls go through the proxy using the official [`@coingecko/coingecko-typescript`](https://github.com/coingecko/coingecko-typescript) SDK, so the key never ships in the APK. Network: `solana`.

| Feature | Endpoint |
|---|---|
| Mint / freeze authority, honeypot, top-10 holder share, holder count, dev holding, GT score, launchpad, socials | `GET /onchain/networks/solana/tokens/{address}/info` |
| Price, FDV, liquidity, 24h volume, top pools (pool age, 1h buys/sells, price change) | `GET /onchain/networks/solana/tokens/{address}?include=top_pools` |
| Largest single wallet (excluding pools) | `GET /onchain/networks/solana/tokens/{address}/top_holders` (Analyst) |
| 7-day holder trend | `GET /onchain/networks/solana/tokens/{address}/holders_chart` (Analyst) |
| 1h sell vs buy volume | `GET /onchain/networks/solana/pools/{pool}/trades` |
| 24h chart | `GET /onchain/networks/solana/pools/{pool}/ohlcv/hour` |
| Watchlist prices | `GET /onchain/simple/networks/solana/token_price/{addresses}` |
| Resolve shared addresses / pool links | `GET /onchain/networks/solana/tokens/multi/{addresses}`, `/pools/multi/{addresses}` |
| `$TICKER` search | `GET /onchain/search/pools?network=solana` |
| Home-screen widget | `GET /onchain/simple/networks/solana/token_price/{addresses}` |
| Price alerts (background) | `GET /onchain/simple/networks/solana/token_price/{addresses}`; full verdict re-check for Seeker Genesis holders |

Data is attributed on every screen: "On-chain data provided by GeckoTerminal · Powered by CoinGecko API".

## How Solana Mobile is used

- **Seeker Connect + Mobile Wallet Adapter** (`@solana-mobile/seeker-connect-react-native`): connect, Sign in with Solana, sign transactions. Works with Seed Vault on Seeker and any MWA wallet (Solflare, Jupiter Mobile, Fake Wallet).
- **One-tap buy**: the proxy gets a quote and builds the swap with the official Jupiter SDK (`@jup-ag/api`, Swap API v1); the wallet signs and sends it via MWA (`signAndSendTransactions`).
- **Seeker Genesis Token**: verified server-side after SIWS with `@solana-mobile/skr-genesis-token`. Holders get unlimited watchlist slots and priority alerts.
- **SKR**: balance of mint `SKRbvo6Gf7GondiT3BbTfuRDPqLWei4j2Qy2NPGZhW3` unlocks 25 watchlist slots and a badge.
- **Android share sheet**: native share intent (text and images) with on-device ML Kit OCR (bundled model, works offline). Shared X post links are turned into the post text via X's public oEmbed endpoint on the proxy.

## Not financial advice
Signals are automated and can be wrong.
