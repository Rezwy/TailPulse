# PRD — TailPulse (Long-Tail Token Radar & One-Tap Seeker Execution)

**Versi:** 1.0 (Hackathon Sprint Spec)  
**Tanggal:** 11 Desember 2026  
**Target Hackathon:** Long Tail: a CoinGecko API Hackathon on Solana — **Track 5: Seeker Mobile Apps**  
**Batas Waktu:**
- Klaim CoinGecko Analyst API Key: **12 Des 2026, 23:59 UTC** ([Form Tally](https://tally.so/r/4arjxO))
- Submit Proyek di Superteam Earn: **15 Des 2026, 23:59 UTC**

---

## 1. Ringkasan Produk & Nilai Utama

**TailPulse** adalah aplikasi Android native (*Expo / React Native*) untuk trader mobile Solana yang ingin mendeteksi anomali likuiditas pada token *long-tail / micro-cap* secara cepat dan langsung mengeksekusi swap dalam satu layar tanpa berpindah aplikasi.

### Masalah yang Diselesaikan
- Terminal DEX desktop (seperti DexScreener) terlalu padat untuk layar HP dan lambat dipakai mengambil keputusan cepat.
- Trader mobile harus berpindah-pindah aplikasi antara screener, pengecek keamanan kontrak/likuiditas, dan aplikasi wallet/DEX untuk melakukan swap.

### Kenapa Masuk Akal Hanya di HP (*Seeker Mobile Lens*)
- **Pocket Radar (2-Second Read):** UI kontras tinggi yang merangkum anomali volume-terhadap-likuiditas dan skor kesehatan token untuk satu jempol.
- **One-Tap Thumb Execution:** Preset nominal cepat (`0.05`, `0.1`, `0.25 SOL`) yang langsung merakit transaksi Jupiter Swap dan memicu tanda tangan native melalui **Solana Mobile Wallet Adapter (MWA)**.
- **Haptic & Local Alerts:** Getar taktil (*haptic feedback*) saat sinyal muncul atau swap terkirim, serta notifikasi lokal (`expo-notifications`) untuk token di *watchlist*.

---

## 2. Scope Lock (In-Scope vs Non-Goals)

### In-Scope (Wajib Selesai untuk MVP)
1. **Thin API Proxy (`proxy/`):** Backend ringan (Vercel Serverless / Cloudflare Workers) dengan cache 15–30 detik untuk menyembunyikan API key dari APK.
2. **Native Android App (`mobile/`):** Di-scaffold dari template resmi `npx solana-mobile@latest create` (Expo + TypeScript + MWA).
3. **3 Layar Utama:**
   - **Radar Feed:** Daftar token *long-tail* Solana yang sedang mengalami lonjakan aktivitas (`Volume / Liquidity` tinggi).
   - **Token Detail, Risk Gauge & One-Tap Swap:** Breakdown kesehatan token + eksekusi swap Jupiter via MWA.
   - **Watchlist:** Daftar pantau lokal (`AsyncStorage`) dengan ambang batas notifikasi lokal.
4. **Kepatuhan Hackathon:** Atribusi `"Data by Coingecko API"`, *disclaimer* skor risiko milik TailPulse, `.apk` terpasang & teruji di Android nyata, `README.md` lengkap.

### Strict Non-Goals (Dilarang Ditambah di Tengah Jalan)
- **Tidak ada smart contract Rust/Anchor kustom.**
- **Tidak ada login/auth email, Supabase, atau database backend.** Semua state user (watchlist, preferensi alert) disimpan di `AsyncStorage` HP.
- **Tidak ada social feed, komentar, atau grafik candlestick kompleks.**
- **Tidak ada multi-chain** (khusus jaringan `solana`).
- **Tidak ada PWA / webview wrapper** (dilarang oleh aturan Track 5).

---

## 3. Arsitektur Sistem & Struktur Repo

```text
TailPulse/
├── PRD.md                  # Dokumen spesifikasi ini
├── README.md               # Dokumentasi publik & link APK (syarat submit)
├── proxy/                  # Thin backend proxy (Vercel / Cloudflare Worker)
│   ├── .env.example
│   └── ...
└── mobile/                 # Expo React Native app (via npx solana-mobile@latest create)
    ├── .env.example
    └── ...
```

### Aturan Keamanan Kredensial (Kritis)
- `COINGECKO_API_KEY` (header `x-cg-pro-api-key`) dan `JUPITER_API_KEY` (opsional) **HANYA** boleh berada di environment variable `proxy/`.
- File `.apk` **tidak boleh** mengandung API key CoinGecko atau Jupiter dalam bentuk apa pun.
- Seluruh `.env` wajib masuk `.gitignore`; hanya `.env.example` yang di-commit ke GitHub.

---

## 4. Kontrak API (`proxy/` ↔ `mobile/`) & Logika Inti

### 4.1 Upstream Data Sources
- **CoinGecko Analyst API** (`https://pro-api.coingecko.com/api/v3`, network ID: `solana`):
  - `GET /onchain/pools/megafilter?networks=solana&checks=good_gt_score` *(Catatan: filter `no_honeypot` tidak didukung di Solana, wajib pakai `good_gt_score` + cek manual `token/info`)*.
  - `GET /onchain/networks/solana/trending_pools`
  - `GET /onchain/networks/solana/new_pools`
  - `GET /onchain/networks/solana/tokens/{address}/info` (mint/freeze authority, GT Score, holder count, logo).
- **Jupiter Swap API** (via `lite-api.jup.ag/swap/v1` atau `api.jup.ag/swap/v1` / `v2` jika menggunakan key):
  - Quote & rakit `swapTransaction` (base64 versioned transaction).

### 4.2 Endpoint Proxy Internal

#### 1) `GET /api/radar?mode=anomalies|trending|new`
- **Cache TTL:** `20 detik`
- **Proses Proxy:**
  - Ambil pool dari CoinGecko sesuai `mode` (default `anomalies` dari kombinasi `trending_pools` + `megafilter` + `new_pools`).
  - Filter awal: abaikan pool dengan likuiditas `< $5,000` (untuk menghindari token spam mati total), kecuali pada mode `new` dengan batas minimal `$1,000`.
  - Hitung **`anomalyRatio`** = `volume_usd.h1 / reserve_in_usd` (seberapa agresif perputaran volume 1 jam dibanding total likuiditas pool).
  - Urutkan menurun berdasarkan `anomalyRatio` (atau `tx_count_h1`).
- **Response JSON (`RadarItem[]`):**
  ```json
  {
    "updatedAt": "2026-12-11T03:30:00Z",
    "attribution": "Data by Coingecko API",
    "items": [
      {
        "poolAddress": "...",
        "tokenAddress": "...",
        "symbol": "TOKEN",
        "name": "Token Name",
        "logoUrl": "https://...",
        "dex": "raydium",
        "priceUsd": 0.0042,
        "priceChangeH1": 48.5,
        "priceChangeH24": 120.2,
        "liquidityUsd": 85000,
        "volumeH1Usd": 210000,
        "volumeH24Usd": 940000,
        "fdvUsd": 420000,
        "anomalyRatio": 2.47,
        "poolCreatedAt": "2026-12-10T18:00:00Z",
        "buysH1": 312,
        "sellsH1": 140
      }
    ]
  }
  ```

#### 2) `GET /api/token/:address`
- **Cache TTL:** `20 detik`
- **Proses Proxy:**
  - Panggil `/onchain/networks/solana/tokens/{address}/info` dan pool teratas token tersebut.
  - Hitung **TailPulse Liquidity Health Score (0–100)** secara deterministik:
    - **Liquidity-to-FDV Ratio (maks 30 poin):** `>= 15%` → 30, `5–15%` → 20, `1–5%` → 10, `< 1%` → 0.
    - **Buy vs Sell Pressure 24h/1h (maks 25 poin):** Rasio transaksi beli terhadap total transaksi (`buys / (buys + sells)`). Seimbang/positif (`0.45–0.75`) → 25; ekstrem jual (`< 0.35`) → 5.
    - **Pool Age & Maturity (maks 20 poin):** `>= 7 hari` → 20, `24 jam – 7 hari` → 12, `< 24 jam` → 5.
    - **Token Authority Safety (maks 25 poin):** `mint_authority == null` (+15 poin), `freeze_authority == null` (+10 poin). Jika masih aktif → 0 poin untuk komponen terkait + munculkan warning badge.
  - Tentukan label:
    - `75–100`: **SOLID** (Hijau)
    - `45–74`: **CAUTION** (Kuning/Amber)
    - `0–44`: **HIGH RISK** (Merah)
- **Response JSON (`TokenRiskDetail`):**
  ```json
  {
    "tokenAddress": "...",
    "symbol": "TOKEN",
    "name": "Token Name",
    "priceUsd": 0.0042,
    "gtScore": 68.5,
    "holdersCount": 1420,
    "mintAuthorityDisabled": true,
    "freezeAuthorityDisabled": true,
    "liquidityUsd": 42000,
    "fdvUsd": 420000,
    "poolAgeHours": 16,
    "buysH24": 1820,
    "sellsH24": 910,
    "healthScore": {
      "total": 72,
      "label": "CAUTION",
      "breakdown": {
        "liquidityFdv": 20,
        "buySellPressure": 22,
        "poolAge": 5,
        "authoritySafety": 25
      },
      "warnings": ["Pool age < 24 hours"]
    },
    "disclaimer": "Risk score computed by TailPulse from on-chain metrics; not an official CoinGecko rating.",
    "attribution": "Data by Coingecko API"
  }
  ```

#### 3) `POST /api/swap/quote` & `POST /api/swap/tx`
- **Cache TTL:** `0` (real-time)
- **`POST /api/swap/quote`**
  - Body: `{ inputMint: "So11111111111111111111111111111111111111112", outputMint: string, amountLamports: string, slippageBps: number }`
  - Memanggil Jupiter Quote API dan mengembalikan `outAmount`, `priceImpactPct`, `routePlan` ringkas, serta objek `quoteResponse` mentah.
- **`POST /api/swap/tx`**
  - Body: `{ quoteResponse: object, userPublicKey: string }`
  - Memanggil Jupiter Swap API (`wrapAndUnwrapSol: true`, `dynamicComputeUnitLimit: true`) dan mengembalikan `{ swapTransaction: string }` (base64) untuk ditandatangani oleh MWA di perangkat.

---

## 5. Spesifikasi UI/UX Mobile (3 Layar Utama)

Prinsip visual: **Dark High-Contrast Terminal** (latar `#090B10`, kartu `#121620`, aksen hijau `#22C55E` / kuning `#F59E0B` / merah `#EF4444`, angka monospace tabular).

### Layar 1: Radar Feed (`RadarScreen`)
- **Header:** Logo/judul **TailPulse**, tombol **Connect Wallet** (MWA) di kanan atas (menampilkan short address + saldo SOL jika terhubung).
- **Filter Tabs:** `Anomalies` | `Trending` | `New Pools`.
- **Card Item (Tap untuk buka Detail):**
  - Kiri: Logo, Symbol, DEX badge (`Raydium` / `Meteora` / `PumpSwap`).
  - Tengah: Harga USD + `% 1h` (hijau/merah) + rasio `Vol/Liq` (mis. `2.5x`).
  - Kanan: Pill likuiditas (`$85K Liq`) + tombol bintang cepat untuk tambah ke Watchlist.
- **Footer wajib:** Teks jelas **`Data by Coingecko API`** + tombol *pull-to-refresh*.

### Layar 2: Detail, Risk Gauge & One-Tap Swap (`TokenDetailScreen`)
- **Header Ringkas:** Nama, symbol, harga live, 1h & 24h change, tombol copy mint address.
- **Pocket Liquidity & Risk Gauge:**
  - Angka besar **Health Score (0–100)** dengan bar warna (`SOLID` / `CAUTION` / `HIGH RISK`).
  - 4 indikator ringkas dalam grid 2x2: `Liq / FDV`, `Buy / Sell 24h`, `Pool Age`, `Mint & Freeze Auth` (`Revoked ✓` atau `Active ⚠`).
  - **Disclaimer kecil di bawah gauge:** *"Health score is calculated by TailPulse using CoinGecko on-chain data; not financial advice or a CoinGecko rating."*
- **Panel One-Tap Swap (Bottom Sticky / Card Utama):**
  - Pilihan nominal cepat: **`0.05 SOL`** | **`0.1 SOL`** | **`0.25 SOL`** (+ opsi `0.01 SOL` untuk tes cepat).
  - Auto-fetch **Jupiter Quote** (menampilkan estimasi token diterima + `Price Impact %`).
  - Tombol aksi utama:
    - Jika wallet belum terhubung: **`Connect Wallet (MWA) to Swap`**
    - Jika sudah terhubung: **`One-Tap Swap • X SOL`** → deserialisasi `VersionedTransaction` → `transact()` MWA `signAndSendTransactions` (atau `signTransactions` + kirim via Solana RPC) → haptic sukses + tautan lihat transaksi di Solscan.

### Layar 3: Watchlist & Local Alerts (`WatchlistScreen`)
- Menyimpan token favorit pengguna di `AsyncStorage`.
- Pengguna dapat mengaktifkan alert target per token (mis. *"Beri tahu jika perubahan 1h > +20% atau Vol/Liq > 2.0x"*).
- Saat aplikasi aktif/dibuka (*foreground polling* tiap 60 detik atau tombol *Check Alerts*), memicu notifikasi lokal via `expo-notifications` + getar `expo-haptics` bila target tercapai.
- Footer tetap menampilkan **`Data by Coingecko API`**.

---

## 6. Rencana Kerja 4 Hari (11–15 Des 2026)

| Hari | Target Wajib | Stop-Loss / Mitigasi Risiko |
| --- | --- | --- |
| **Hari 1 (Jum, 11 Des)** | 1. Klaim CoinGecko Analyst API key.<br>2. Buat `proxy/` + uji live endpoint CoinGecko & Jupiter.<br>3. Scaffold `mobile/` via `npx solana-mobile@latest create` + jalankan **EAS Preview Build** pertama agar profil native & MWA siap. | Jika sampai malam API key CoinGecko belum turun, kerjakan seluruh `proxy/` dan `mobile/` memakai struktur JSON mock yang identik sambil menunggu email key. |
| **Hari 2 (Sab, 12 Des)** | 1. Deploy `proxy/` ke Vercel/Cloudflare.<br>2. Implementasi **Liquidity Health Score**, **Radar Feed**, dan **Token Detail & Risk Gauge** di `mobile/` dengan data live. | Jangan habiskan > 2 jam untuk styling. Jika Watchlist menghambat, tunda ke Hari 3 atau sederhanakan jadi bookmark statis. |
| **Hari 3 (Min, 13 Des)** | 1. Integrasikan **Jupiter Swap** + **MWA sign & send** di HP Android (Oppo A18) dengan saldo SOL kecil.<br>2. Selesaikan **Watchlist + `expo-notifications`** + haptic feedback. | Wajib berhasil minimal **1 transaksi swap nyata** di HP Android malam ini. |
| **Hari 4 (Sen, 14 Des)** | 1. Build `.apk` final via **EAS Build** dan verifikasi di fresh install HP.<br>2. Upload `.apk` ke GitHub Releases.<br>3. Lengkapi `README.md`, screenshot/GIF, rekam video demo (≤ 90–180 detik), post di X, dan submit sebelum **15 Des, 23:59 UTC**. | Tidak ada penambahan fitur baru di Hari 4; fokus penuh pada stabilitas `.apk`, video demo, dan kepatuhan syarat submit. |

---

## 7. Checklist Kepatuhan Submission (Track 5: Seeker Mobile Apps)

- [ ] Dimulai dari template resmi `npx solana-mobile@latest create` (native Android, **bukan** PWA/webshell).
- [ ] Alur **Connect & Sign via MWA** berjalan nyata saat juri menginstal `.apk`.
- [ ] **Nol API key** di dalam repo GitHub maupun bundle `.apk` (semua lewat `proxy/`).
- [ ] Atribusi **`Data by Coingecko API`** tampil di setiap layar yang memuat data pasar.
- [ ] Disclaimer bahwa *Health Score* dihitung oleh **TailPulse** (bukan milik CoinGecko) tampil jelas di layar Detail.
- [ ] File `.apk` instalabel diunggah ke GitHub Releases dan ditautkan langsung di `README.md`.
- [ ] `README.md` memuat: cara setup, `.env.example`, bagian **"How Coingecko API is used"**, **"How Solana Mobile is used"**, dan **2–4 screenshot/GIF**.
- [ ] Video demo **≤ 3 menit** (dapat diakses publik) memperlihatkan data live CoinGecko + alur MWA connect & sign di HP/emulator.
- [ ] Post di X menandai `@coingecko_api` dan `@superteam`, lalu submit ke listing **Track 5: Seeker Mobile Apps** di Superteam Earn.
