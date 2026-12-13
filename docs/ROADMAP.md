# Gecko Lens roadmap

_Last updated 13 Dec 2026. Covers what comes after 1.0.4 (buy with any token, verdict filters)._

## Status (13 Dec 2026)

| Item | State |
|---|---|
| A. Clipboard prompt, Paste button, recents | **Already existed** (`ClipboardPrompt`, `RecentList`); the first draft of this plan wrongly listed them as missing |
| A. Shared verdict links open the app | **Built**: `/t/<mint>` app link in `app.json`, handled in `+native-intent.tsx` (needs a new build) |
| A. Quick-settings tile | Not started (needs a native Kotlin module) |
| A. More link types in the extractor | Already handled (pump.fun, DexScreener, GeckoTerminal tested); Solscan / Birdeye paths not yet checked |
| B. Shareable verdict page + link in shared text | **Built**: proxy `/t/:mint` (link preview tags, escaped), shared text now carries the link. PNG preview image not built (the image share card in the app already exists) |
| C. Holdings alerts, developer-sold / whale / holders-leaving signals | **Built** and tested on the phone side; re-check budget now rotates through all tokens |
| C. Server-side push alerts | Not started (needs D1 + Cron + Expo push credentials) |
| D. Close empty accounts | **Built** (proxy plan + app screen + fee support, fee off until `CLEANUP_TREASURY` is set) |
| D. Burn spam, revoke, sweep dust | Not started |
| E. Portfolio and track record | Not started |
| F. Developer history | Not started (needs a data-provider key) |
| G. Early-buyer collection | Not started (needs D1 + Cron) |
| H. Scan counters | **Built** (anonymous per-token per-day counts), switched off until the D1 database is created |

**Needs you before it can go live:** redeploy the proxy; create the D1 database (`wrangler.toml` has the steps); decide the cleanup treasury wallet and fee; ship a new app build (the app link and new screen need native config); privacy policy wording for scan counters.

## The goal

Gecko Lens should be the app a Solana trader opens **before** a trade, **after** a trade, and **whenever something they hold changes**. Today it covers the first moment well (scan, verdict, buy). This plan adds the other two, plus a reason to come back every day (portfolio), and a way to make money that users don't mind paying (cleanup, swap fees).

Each feature below has: what the user gets, what we already have, how to build it, how hard it is, what can go wrong, and when it counts as done.

---

## Summary

| # | Feature | Phase | Effort | Why it matters |
|---|---|---|---|---|
| A | Scan from anywhere (clipboard, quick-settings tile, links) | 1 | M | Fewer taps than the share sheet; more scans per user |
| B | Shareable verdict cards | 1 | S | Free marketing in Telegram and X, needs no user numbers |
| C | Alerts on tokens you hold (dev sold, whale dumped, liquidity pulled) | 1 → 2 | M | Turns a one-time scan into an ongoing guard |
| D | Wallet cleanup (reclaim rent, burn spam, revoke, sweep dust) | 2 | M | Visible SOL back in the user's wallet; first paid feature |
| E | Portfolio tracker + track record | 3 | M → L | A daily-open screen |
| F | Developer history | 4 | M (with a data provider) | The signal people dig for by hand on block explorers |
| G | Early-buyer wallet reputation | 4+ | L | Hard to copy, but needs weeks of collected data |
| H | Social proof (scan counts) | collect now, show later | S | Only worth showing once the numbers are real |
| — | Check every transaction before signing | dropped | — | Not possible on Android; see below |

Effort: S ≈ under a week, M ≈ 1–3 weeks, L ≈ over a month, for one developer.

---

## Dropped: check every transaction before you sign

With Mobile Wallet Adapter, a dApp talks straight to the wallet app. No third app can see, intercept or annotate that request, and Android doesn't allow it. Only the wallet sees what is being signed.

What's still possible, later and only if wanted:
- **Partner with wallets.** Offer the verdict as an API that a wallet (Solflare, Jupiter Mobile, Seed Vault) shows in its own signing screen. This is a business-development task, not an app feature.
- **Transactions Gecko Lens builds itself** (buy, sell, cleanup) are already shown in plain English before signing, and Phase 2 adds a simulation step (see D).

---

## Shared groundwork (do first, it unblocks most phases)

The proxy has no storage or scheduled jobs yet (only a per-IP rate limiter in `wrangler.toml`), and alerts run only on the phone.

| Piece | What for | Notes |
|---|---|---|
| **Cloudflare D1** database | scan counters (H), alert subscriptions (C), early-trade dataset (G), share-card links (B) | One `migrations/` folder; keep rows free of wallet addresses where possible |
| **Cron Triggers** on the Worker | server-side alert checks (C), radar trade collection (G), daily price snapshots (E) | Start with every 5 min |
| **Push notifications** (Expo push service → FCM) | alerts that don't depend on Android's 15-min background limit | App registers a push token; the server stores token + mints, never the wallet |
| **Paid RPC** (Helius) | cleanup transactions, history, developer lookup | Public RPC is rate-limited and lacks history methods; key stays in the Worker |
| **Jupiter platform fee** | revenue on buys, sells and dust sweeps | Swap API v1 supports `platformFeeBps` on the quote plus a `feeAccount` on the swap; show the fee in the quote summary |
| **Privacy policy update** (`proxy/src/legal.ts`) | push tokens and counters are new data | Describe what's stored and for how long before shipping C and H |
| **Feature flags** | ship things off by default, turn on remotely | A `/v1/config` endpoint returning flags is enough |

---

## Phase 1: more scans, more reach

### A. Scan from anywhere

**User gets:** copy an address or link anywhere and Gecko Lens offers to scan it the moment it opens; a one-tap tile in Android's quick settings; tapping a Gecko Lens link opens the token straight away.

**Already have:** share-sheet intake with OCR and link parsing (`features/scan/extract.ts`, `intake.ts`), the `geckolens://` scheme, and an `assetlinks.json` served by the Worker (so verified https app links are close).

**Build:**
1. **Clipboard check on open.**
   - When the app comes to the foreground, read the clipboard with `expo-clipboard`, run it through the existing extractor, and show a banner: "Scan $XYZ from your clipboard?"
   - Android rules: since Android 10 only the app in front can read the clipboard (fine, we only read on open). Since Android 12 the system shows a "Gecko Lens pasted from your clipboard" toast each time we read.
   - To keep that from getting annoying: a setting "Check clipboard when I open Gecko Lens" (on by default, explained during onboarding), and remember a hash of the last thing checked so the same content isn't offered twice.
   - Also add a visible **Paste & scan** button on the home tab as the zero-surprise option.
2. **Quick-settings tile.**
   - Needs native code: a small Expo module with a Kotlin `TileService`, plus a config plugin (like the existing `plugins/with-dapp-store-signing.js`).
   - Tapping the tile opens the app on a scan-clipboard route. The app is then in front, so reading the clipboard is allowed.
   - Android 13+: offer "Add tile" from settings with `requestAddTileService`. Android 14+: launch with `startActivityAndCollapse(PendingIntent)`.
3. **Links.**
   - Add `https://<worker>/t/<mint>` as a verified app link. It opens the token in the app; without the app, it shows a web page with the verdict and a dApp Store link (the same page share cards use, see B).
   - Recognise more inputs in the extractor: Solscan, Birdeye, DexScreener, pump.fun, Jupiter and GeckoTerminal URLs.
   - Don't register the `solana:` scheme. It's Solana Pay; wallets own it, and appearing in that chooser would confuse people. Parse `solana:` and Blink URLs when they're shared or pasted instead.
4. **Recent scans** list on the home tab, so a scan from the tile or clipboard is easy to find again.

**Effort:** clipboard + links + recents S; tile M (native module).
**Risks:** the Android 12 paste toast may feel intrusive, so watch reviews; OEM quick-settings quirks.
**Done when:** copying a mint in Telegram, then opening Gecko Lens, scans it in one tap; the tile works on a Seeker and on a stock Android 14 device.

### B. Shareable verdict cards

**User gets:** a "Share verdict" button that produces an image (token, verdict, top 3 reasons, "Checked with Gecko Lens") and a link.

**Build:**
- An image endpoint on the Worker (`/t/<mint>/card.png`, rendered with Satori or a similar SVG-to-PNG library) so Telegram and X show a rich preview from the link alone.
- The `/t/<mint>` page: the verdict summary, a timestamp ("checked 2 min ago, verdicts change"), and an install link.
- In the app: share the link plus the image through the Android share sheet.

**Effort:** S. **Risk:** a card for a token that later rugs still says "LOOKS OK". Always print the check time and re-check when the link is opened.
**Done when:** a link pasted in Telegram shows the card as its preview.

### C. Alerts on tokens you hold — first version

**User gets:** "PEPE: the developer just sold 80% of their tokens", "BONK2: largest holder dumped", "XYZ liquidity pulled", for what they **hold**, not only what they watch.

**Already have:** device-side alerts every ~15 min for the watchlist: price moves, liquidity pulled from its peak (`LIQUIDITY_PULL_PCT = 50`), and verdict changes (3 re-checks per run, 10 for Genesis holders) in `features/alerts/logic.ts` and `task.ts`. The scan already returns `devHoldingPct` and the largest wallet's share (Analyst plan).

**Build (on the phone, no server needed yet):**
1. **Holdings join the check.** A toggle "Alert me about tokens I hold": held tokens worth over $5 (from Wallet Health) are checked alongside the watchlist, without counting against watchlist slots.
2. **New signals** in `evaluateAlerts`; store the extra fields in each token's `Baseline`:
   - **Developer sold:** `devHoldingPct` falls by ≥ 50% of its previous value (e.g. 8% → 3%).
   - **Whale dump:** the largest single wallet's share drops by ≥ 5 percentage points.
   - **Holders leaving:** holder count down ≥ 15% in 24h (holders chart).
   - **New supply:** total supply rises while mint authority is still enabled.
3. Every alert opens the token screen with that reason highlighted, plus a **Sell** button.

**Effort:** M. **Risk:** too many alerts. Set per-type thresholds, send at most one alert per token per hour, and let people turn each type off.
**Done when:** each new signal has a unit test in `logic.test.ts`, and holdings alerts can be toggled in settings.

---

## Phase 2: reliable alerts and wallet cleanup

### C (continued). Server-side alerts

Android's background tasks run at most every 15 min and are often delayed more by battery saving. For alerts that matter (developer sold, liquidity pulled), minutes count.

- The app sends `{ pushToken, mints[] }` to `/v1/alerts/subscribe`. No wallet address is stored.
- A Cron job every 5 min re-scans subscribed mints, de-duplicated across users (a popular token costs one scan however many people hold it), diffs against the last stored snapshot, and sends push notifications.
- **Perk:** Seeker Genesis and SKR holders get server alerts at 5-min speed; everyone else keeps the phone check. This replaces "priority alerts" with something people can feel.
- **Cost control:** cap mints per user and reuse the existing scan cache.

### D. Wallet cleanup

**User gets:** one screen that says "You can get back 0.084 SOL and remove 23 junk tokens", then does it in one approval.

**Already have:** Wallet Health reads every token account, values them, scans the largest ones, and flags unpriced tokens as likely scam airdrops.

**Build:** the proxy builds the transactions with `@solana/kit`, and the app signs them with MWA. Four actions:

| Action | What it does | Details |
|---|---|---|
| **Close empty accounts** | Each empty token account holds ~0.002 SOL of rent; closing returns it | `closeAccount` instructions, ~20 per transaction. Skip frozen accounts (can't close) and Token-2022 accounts holding withheld transfer fees (harvest first, or skip and explain) |
| **Burn spam** | Removes unpriced or AVOID tokens and reclaims their rent | `burn` then `closeAccount`. The user ticks which ones; nothing is pre-selected that has a market price. Warn never to open "claim" links that come with spam tokens |
| **Revoke spending permission** | Removes a delegate that could move the user's tokens | Token accounts with a `delegate` field get a `revoke` instruction. Delegates are rarer on Solana than approvals on Ethereum, so show this section only when there's something to revoke |
| **Sweep dust into one token** | Turns many small balances into SOL, USDC, or a token the user picks | One Jupiter swap per token, signed together (MWA takes several transactions in one request). Tokens with no route are offered for burning instead |

Every batch is **simulated before signing** (`simulateTransaction`) so the screen shows the exact SOL that comes back after fees.

Not to be confused: the Token-2022 **permanent delegate** extension can't be revoked. It means the issuer can take tokens from any holder, so it belongs in the **verdict** as a red flag, not in cleanup.

**Charging for it (your idea):**
- **Fee:** take a share of what comes back, added as a SOL transfer to a Gecko Lens treasury inside the same transaction, e.g. 10–15% of reclaimed rent. Shown up front: "You get 0.071 SOL, Gecko Lens fee 0.013 SOL."
- **Sweep revenue:** the Jupiter platform fee on each dust swap.
- **Perks:** Genesis holders get cleanup free or at a lower fee; SKR holders get a discount.
- **Tease:** Wallet Health already knows what can be reclaimed, so show "0.084 SOL waiting for you" there to drive people to the paid action.

**Effort:** M. **Risks:**
- Burning by mistake: require a review screen and never auto-select anything with a price.
- Transaction size limits: batch and test with wallets that hold 100+ accounts.
- Fee wording must be crystal clear, or dApp Store review and users will push back.

**Done when:** a test wallet with empty, spam and dust accounts is cleaned in one session; the SOL reclaimed matches the simulation; the fee shows before signing.

---

## Phase 3: portfolio tracker and track record

### E. Portfolio tracker

**User gets:** total value, 24h change, a value-over-time chart, allocation by token with each one's verdict, across several wallets.

**Build in two steps:**
1. **Holdings and value (S).**
   - Build on Wallet Health: total, 24h change per holding (CoinGecko prices already include it), allocation.
   - Add a daily snapshot so the chart grows over time: store on the phone, or have the Cron job snapshot subscribed wallets if the user opts in.
   - Add **watch-only wallets** by address or `.skr` name (name lookup already exists in `skrName`).
2. **Profit and loss (M → L).** Needs the price paid for each token:
   - **Trades made in Gecko Lens:** exact. Record amount in, amount out, price and signature locally when a buy or sell completes (`useBuy` already has the signature and quote).
   - **Trades made elsewhere:** read swap history from Helius parsed transactions, price each one at its time with CoinGecko OHLCV, and use average cost. Mark these "estimated". History calls cost credits, so limit full history to perk holders or a paid tier.

### Track record

**User gets:** "Since you started using Gecko Lens: 6 buys of tokens marked AVOID, 5 are down over 80%, −$412. Buys of LOOKS OK tokens: +$96."

- Only honest for **in-app buys**, where we know the verdict at the time of purchase. Store `verdictAtBuy` with each trade record from E.
- For outside trades, say "verdict when bought: unknown" rather than guessing from today's verdict.
- A monthly recap notification ("Your November in Gecko Lens") is a natural return trigger.

**Effort:** M after the trade log exists. **Done when:** the numbers reconcile with Solscan for a test wallet's in-app trades.

---

## Phase 4: who's behind the token

### F. Developer history — how possible is it?

**Possible, with caveats. The quickest route is a data provider; doing it ourselves is slower and more expensive.**

What's needed:
1. **Find the creator of a token.** CoinGecko gives the developer's holding but not their address. Options:
   - A provider that already maps tokens to deployers: [Solana Tracker](https://docs.solanatracker.io/data-api/tokens/get-tokens-by-deployer) lists tokens by deployer, and [Mobula](https://docs.mobula.io/rest-api-reference/endpoint/token-dev-history) has a deployer activity feed.
   - DIY: Helius [`getTransactionsForAddress`](https://www.helius.dev/docs/rpc/gettransactionsforaddress) with `sortOrder: 'asc'` on the mint returns its oldest transaction, and its signer is usually the creator. This method is Helius-only and needs a paid plan (reportedly 100 credits per call).
2. **List the creator's other tokens.** Providers return this directly. DIY means scanning the creator's history for token-create instructions (pump.fun and other launchpads), which is more calls and more parsing.
3. **Decide which of those tokens "died".** Price and liquidity for many mints at once come from CoinGecko's multi-token endpoint, which we already use. "Died within 24h" needs the full price history per token, so start with "now dead": liquidity under $1k, or price down 90%+ from its peak.

**Catch:** serious ruggers use a fresh wallet per launch, so "first launch" can be a lie. The stronger signal is **where the deployer's SOL came from**: the wallet that funded it often funded earlier rugs too. Add that as a second step.

**Plan:** start with one provider behind a proxy endpoint `/v1/token/<mint>/developer`. Show "This developer launched N tokens; M are dead now", and feed it into the verdict as a reason. Effort M, mostly integration plus provider cost. Switch to DIY only if provider costs grow.

### G. Early-buyer wallet reputation

**User gets:** "4 of the first 20 buyers were also early in tokens that later collapsed."

This is the hard one. No cheap provider offers it, and CoinGecko's pool-trades endpoint only returns recent trades, so early buyers of an older token can't be recovered later. **The way in is to start collecting now:**
- New Launch Radar already finds pools minutes after launch. A Cron job saves the first trades of each new pool (wallet, side, amount, time) into D1 while they're still in CoinGecko's trade window.
- A day or a week later, record each token's outcome (alive or dead).
- A wallet's reputation is the share of its early buys that ended dead. Once there's enough history, flag tokens whose early buyers are mostly bad-reputation wallets.

**Effort:** collection S (start in Phase 1 so data piles up); feature L. **Risks:** storage growth (keep only the first N trades per pool and expire old rows); bundled launches where one person uses many wallets (group wallets funded from the same source).

---

## H. Social proof — numbers first, display later

Agreed: a counter that says "3 people scanned this" hurts more than it helps.

- **Now:** count scans per mint on the server (anonymous counter in D1 or Workers Analytics Engine). Nothing is shown.
- **Show only when it's meaningful:** e.g. a mint scanned 100+ times in 24h gets "Scanned 1.2k times today on Gecko Lens", and a **Trending on Gecko Lens** list appears once daily users are in the thousands.
- **Until then:** verdict cards (B) do the social job without needing numbers.

---

## Order of work

1. **Groundwork:** D1, Cron, push setup, Helius key, privacy policy, flags. Start radar trade collection (G) and scan counting (H) right away; they cost little and data accumulates.
2. **Phase 1:** A (clipboard, links, recents → tile), B, C phone version.
3. **Phase 2:** C server push (perk), D cleanup with fees, Jupiter platform fee on buys and sells.
4. **Phase 3:** E holdings + in-app trade log → track record → outside-trade profit and loss.
5. **Phase 4:** F through a provider; G once enough data has been collected.

## How we'll know it's working

| Measure | Target signal |
|---|---|
| Scans per active user per week | goes up after A |
| Installs from `/t/<mint>` links | B is spreading |
| Users with holdings alerts on; alert tap-through | C is useful, not noisy |
| SOL reclaimed, cleanup revenue, swap-fee revenue | D and the platform fee pay for the Analyst key and RPC |
| Days per week the app is opened | E creates a daily habit |
