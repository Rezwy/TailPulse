# Mobile Workspace Rules

Before creating or modifying any file in `app/`, `components/`, or `src/`:
1. Read `DESIGN.md` in full and strictly enforce the Black–White–Gold palette (`#09090B`, `#131316`, `#27272A`, `#FAFAFA`, `#F59E0B`), `Urbanist` font family, spacing (`4, 8, 12, 16, 20, 24`), `borderRadius` (`16` cards, `999` pills), and zero inner strokes.
2. Centralize all colors, fonts, spacing, and radii in `src/theme/tokens.ts`. Never hardcode hex colors inside screens or components.
3. Apply `fontVariant: ['tabular-nums']` on every price, volume, percentage, score, and SOL amount.
4. Keep bottom tab labels (`Radar`, `Watchlist`) completely unclipped across web and Android (Oppo A18 / Solana Seeker) with safe-area bottom padding.
5. Keep existing Expo Router navigation (`app/(tabs)/_layout.tsx`, `app/token/[address].tsx`), Solana Mobile Wallet Adapter (`useMobileWallet` / `signAndSendTransactions`), and proxy API integrations (`src/api.ts`) intact; never replace real API calls with mock data.
6. Keep `Data by Coingecko API` attribution visible across data screens (`AttributionFooter`).
