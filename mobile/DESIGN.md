# DESIGN.md — TailPulse (Black–White–Gold Mobile Architecture)

## 1. Visual Philosophy
- **Reference:** Sleek Phantom-inspired layout on a Crisp White Canvas (`#FFFFFF` + Elevated Zinc `#F4F4F5` + Obsidian Black `#09090B` + Electric Gold `#F59E0B`), spacious 2-row token cards so tickers never truncate, thumb-friendly, zero drop shadows.
- **Grid System:** Strict 4px / 8px base increment (`4, 8, 12, 16, 20, 24`). No arbitrary spacing numbers like `13px` or `17px`.
- **Card Geometry & Stroke Discipline:**
  - Grouped list cards and stacked swap panels use `borderRadius: 20`, `backgroundColor: surface` (`#F4F4F5`), with hairline row dividers (`borderSubtle: #E4E4E7`).
  - **NO drop shadows** (`shadow*` / `elevation` forbidden).
  - **NO strokes on inner elements or columns:** inner badges, filter pills, quick-buy buttons (`borderRadius: 999`), metric columns, and avatar circles MUST NOT have `borderWidth` strokes.

## 2. Color Tokens (Centralized in `src/theme/tokens.ts`)
- `canvas`: `#FFFFFF` (Crisp White — main screen background)
- `surface`: `#F4F4F5` (Zinc-100 — grouped token list card, swap cards, & inactive pills)
- `surfacePressed`: `#E4E4E7` (Pressed/elevated neutral fill)
- `borderSubtle`: `#E4E4E7` (1px hairline row divider & tab bar top separator)
- `textPrimary`: `#09090B` (Obsidian Black — token tickers, prices, active pills, secondary CTA)
- `textSecondary`: `#52525B` (Zinc-600 — sub-labels, liquidity, DEX labels)
- `primary`: `#F59E0B` (Electric Gold — primary CTA, swap divider badge)
- `primaryText`: `#B45309` (Deep Amber — high-contrast gold text on light surfaces)
- `primarySoft`: `rgba(245, 158, 11, 0.16)` (Soft gold fill for route badges)
- `onPrimary`: `#09090B` (Obsidian Black text inside Electric Gold buttons)
- `positive`: `#16A34A` (Emerald — `SAFE` badge ≥ 70 & positive 1h delta)
- `positiveSoft`: `rgba(22, 163, 74, 0.14)`
- `warning`: `#B45309` (Deep Amber — `CAUTION` badge 45–69 & Devnet indicator)
- `warningSoft`: `rgba(245, 158, 11, 0.16)`
- `negative`: `#DC2626` (Signal Red — `HIGH RISK` badge < 45 & negative 1h delta)
- `negativeSoft`: `rgba(220, 38, 38, 0.12)`

## 3. Typography & Numeric Rules (`Urbanist` Everywhere)
- **Font Family:** `Urbanist` across all `<Text>` elements (`Urbanist_400Regular`, `Urbanist_500Medium`, `Urbanist_600SemiBold`, `Urbanist_700Bold`, `Urbanist_800ExtraBold`, `Urbanist_900Black`).
- **Font Hierarchy:**
  - Brand Header (`TAILPULSE`) & Token Tickers: weight `900` (`Urbanist_900Black`), uppercase, wide letter-spacing (`0.8`–`1.2`).
  - Screen Title: `24px`, weight `800` (`Urbanist_800ExtraBold`), `letterSpacing: -0.5`.
  - Primary & Secondary Metrics: `15px`–`16px`, weight `700` (`Urbanist_700Bold`), `fontVariant: ['tabular-nums']` (mandatory on all prices, volumes, scores, percentages, and SOL amounts).
  - Micro Labels (`1H VOL`, `LIQUIDITY`, DEX name): `12px`, weight `400` (`Urbanist_400Regular`), color `textSecondary` (`#71717A`).
- **Scan Order (2-Second Rule per Card):**
  1. **Ticker & DEX** (left: `36x36` circular tinted avatar + `$TICKER` & full DEX name without cramped truncation) → **Health Score Badge** (right: `SAFE` / `CAUTION` / `HIGH RISK` + score & star)
  2. **Volume 1h vs Liquidity & Price** (2 clean un-bordered columns: `1H VOL` & `Vol/Liq` vs `PRICE` 1h delta & `LIQUIDITY`)
  3. **1-Tap Buy Pills** (`BUY 0.02 SOL` in Electric Gold `#F59E0B` and `BUY 0.05 SOL` in soft gold)

## 4. Forbidden Patterns (Negative Constraints)
- STRICTLY FORBIDDEN to use raw hex strings inside screen/component JSX or StyleSheets; import only from `src/theme/tokens.ts`.
- STRICTLY FORBIDDEN to add strokes/borders (`borderWidth`) to inner columns, pills, badges, or buttons inside cards.
- STRICTLY FORBIDDEN to clip bottom tab labels (`Radar`, `Watchlist`); bottom tab bar must respect safe-area bottom insets and provide sufficient height (`>= 68`) so icon + label never truncate.
- STRICTLY FORBIDDEN to use more than 2 bottom tabs (`Radar` and `Watchlist`).
