# TailPulse — Long-Tail Token Radar & One-Tap Seeker Execution

**TailPulse** is a native Android Solana mobile app built for the **Long Tail: a CoinGecko API Hackathon on Solana (Track 5: Seeker Mobile Apps)**.

It turns CoinGecko's Solana Onchain DEX & Token Security data into a fast, high-contrast mobile radar with a deterministic **Liquidity Health Score** and **One-Tap Swap** via **Jupiter** + **Solana Mobile Wallet Adapter (MWA)**.

---

## Architecture

```text
TailPulse/
├── PRD.md      # Hackathon scope & API contract specification
├── proxy/      # Thin Vercel Serverless proxy (keeps all API keys off the APK)
└── mobile/     # Native Android Expo React Native app (scaffolded with solana-mobile)
```

- **Zero API keys in the APK:** `COINGECKO_API_KEY`, `HELIUS_API_KEY`, and optional `JUPITER_API_KEY` live exclusively in `proxy/` environment variables.
- **Zero login / backend user DB:** Watchlist and alert thresholds are stored locally on-device with `AsyncStorage`.

---

## How Coingecko API is used

TailPulse uses the CoinGecko Pro/Analyst Onchain API (`https://pro-api.coingecko.com/api/v3`, network `solana`) behind `proxy/`:

1. **Long-Tail Anomaly Radar (`GET /api/radar`):**
   - `/onchain/pools/megafilter?networks=solana&checks=good_gt_score&sort=h1_volume_usd_desc`
   - `/onchain/networks/solana/trending_pools`
   - `/onchain/networks/solana/new_pools`
   - Computes short-term momentum via `anomalyRatio = volume_usd.h1 / reserve_in_usd` and caches responses (`s-maxage=20`).
2. **Pocket Liquidity & Risk Gauge (`GET /api/token/:address`):**
   - `/onchain/networks/solana/tokens/{address}/info` (mint authority, freeze authority, GT Score, holder count)
   - `/onchain/networks/solana/tokens/{address}/pools` (top pool liquidity, FDV, pool age, 24h buy/sell transactions)
   - Computes TailPulse's deterministic **Liquidity Health Score (0–100)** with an explicit UI disclaimer that the score is computed by TailPulse, not CoinGecko.
3. **Attribution:** Displays `Data by Coingecko API` in the app footer across all data screens.

---

## How Solana Mobile is used

- **Official Template:** Built from `npx solana-mobile@latest create` (`expo-web3js-minimal`) with native Android modules and Web3 polyfills (`react-native-quick-crypto`, `react-native-quick-base64`, `react-native-get-random-values`).
- **Mobile Wallet Adapter (MWA):** Uses `@wallet-ui/react-native-web3js` (`MobileWalletProvider` & `useMobileWallet`) for native wallet authorization, balance queries, and `signAndSendTransactions` on Android wallets (Phantom, Solflare, Backpack, Seeker).
- **One-Tap Execution:** Quick SOL presets (`0.01`, `0.05`, `0.1`, `0.25 SOL`) fetch Jupiter swap quotes and deserialize `VersionedTransaction` payloads for single-tap MWA signing.
- **Devnet & Mainnet Switch:** Includes a 1-tap `MAINNET / DEVNET` switch in the header so judges and testers can verify MWA signing risk-free on Devnet or execute real Jupiter swaps on Mainnet.
- **Mobile-Native UX:** High-contrast mobile layout for thumb use, haptic feedback (`expo-haptics`), and on-device Watchlist alert monitoring.

---

## Local Setup

### 1. Deploy or Run `proxy/`

```bash
cd proxy
cp .env.example .env
# Add your COINGECKO_API_KEY and HELIUS_API_KEY to .env
npm install
npm test
npm run dev
```

Deploy `proxy/` to Vercel and configure `COINGECKO_API_KEY`, `HELIUS_API_KEY`, and `USE_MOCK_FALLBACK=false` in Vercel Environment Variables.

### 2. Configure & Build `mobile/`

```bash
cd mobile
cp .env.example .env
# Set EXPO_PUBLIC_PROXY_URL to your deployed Vercel proxy URL (or LAN IP for local dev)
npm install
npx tsc --noEmit
```

Build an installable Android APK using EAS Build:

```bash
eas build -p android --profile preview
```

---

## Screenshots

| Radar (Anomalies) | Fresh Pools | Token Detail & MWA Swap | Watchlist & Alerts |
| :---: | :---: | :---: | :---: |
| ![Radar Anomalies](docs/screenshots/radar-anomalies.jpeg) | ![New Pools](docs/screenshots/radar-new-pools.jpeg) | ![Token Detail & Swap](docs/screenshots/token-detail-swap.jpeg) | ![Watchlist & Alerts](docs/screenshots/watchlist-alerts.jpeg) |

---

## Installable APK & Demo

- **Android APK & Demo Video (Google Drive):** [TailPulse Release Folder (`v1.0.0` APK + 1m31s Demo Video)](https://drive.google.com/drive/folders/1skOlpnJ2cklKFcr7nPuA5VadDWDdrs22?usp=sharing)
  - Includes the installable Android `.apk` (configured with the live Vercel proxy) and a 1m31s end-to-end demo video showing live CoinGecko data + native MWA Connect & Sign in Phantom + Solana Explorer verification.
