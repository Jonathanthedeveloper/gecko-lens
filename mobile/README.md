# Gecko Lens: Android app

Expo SDK 58 / React Native 0.88, started from the Solana Mobile `expo-kit-minimal` template (Seeker Connect + Mobile Wallet Adapter), styled with [Uniwind](https://uniwind.dev) and [HeroUI Native](https://heroui.com/docs/native).

See the [root README](../README.md) for setup. Quick reference:

| Command | What |
|---|---|
| `npm run android` | Build and run the dev client (Expo Go is not supported: MWA, share intent and OCR are native) |
| `npm run dev` | Start Metro for an installed dev client |
| `npm test` | Unit tests (address extraction, providers) |
| `npx tsc --noEmit` | Typecheck |

Key files: `app/` (screens, expo-router), `lib/extract.ts` (address finder), `lib/intake.ts` (share → OCR → candidates), `components/seeker-wallet-provider.tsx` (wallet), `lib/api.ts` (proxy client).
