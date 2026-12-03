# rzzLAB

Public crypto market monitor and trading signals — Markets covers the top 1,000 by market cap; the signal watchlist remains separate at 18 assets.

**Entry · SL · TP** berdasarkan analisis multi-faktor wajib + harga live.

> **Aturan inti:** Setiap sinyal entry **wajib** dibentuk dari 20 faktor pergerakan pasar di bawah. Tidak ada sinyal yang boleh dipublikasikan tanpa mempertimbangkan kerangka ini (bias bullish / bearish / neutral + catatan singkat per faktor yang relevan).

---

## Keputusan produk (tetap — jangan dibelokkan saat garap)

Dikunci dari konfirmasi pemilik: **1B · 2A · 3B · 4A · 5A** + **anti-ai-website skill**.

| # | Topik | Keputusan |
|---|--------|-----------|
| **1B** | **Cakupan aset** | Markets memantau hingga **1.000 aset teratas berdasarkan market cap**. Generator sinyal tetap memakai watchlist terpisah 18 aset; katalog Markets tidak membuat kandidat maupun memublikasikan sinyal. |
| **2A** | **Akses / login** | **MVP 100% publik.** Siapa saja lihat tanpa akun. Tidak ada area member di scope ini. |
| **3B** | **Input sinyal** | **Semi-otomatis dari data** (free-tier aware): pipeline/data membantu menyusun kandidat + faktor; tetap dalam batas API gratis. Bukan pure manual-only, bukan black-box bot tanpa kerangka 20 faktor. |
| **4A** | **Halaman `/method`** | **Mirror penuh 20 faktor** seperti di README (bukan versi dipotong). Sumber kebenaran sama antara docs dan UI. |
| **5A** | **Strategi bisnis** | **Tidak dicantumkan** di README/produk teknis. Tidak ada section monetisasi, membership berbayar, atau alert premium. |
| — | **Budget** | **Rp 0** — Vercel free, GitHub data repo + Actions, API publik Binance/CoinGecko. |
| — | **Design** | Wajib **anti-ai-website skill**: human-crafted, tidak terlihat template AI generik. Jelas, simpel, modern, profesional, data-dense trading desk — bukan hero generik + features + pricing + CTA. |

Kalau suatu fitur bertentangan dengan tabel di atas, **tabel ini yang menang** sampai README diubah sengaja.

---

## 20 Faktor wajib (kerangka sinyal)

### On-Chain & Suplai
1. **Supply & Demand** — penawaran vs permintaan di pasar
2. **Max supply Bitcoin** — batas 21 juta koin
3. **Bitcoin halving** — pemotongan block reward tiap ~4 tahun
4. **Biaya mining & hash rate** — biaya produksi + keamanan jaringan
5. **Token burn, vesting & tokenomics** — mekanisme suplai aset non-BTC
6. **Upgrade jaringan & hard fork** — perubahan protokol yang memengaruhi nilai

### Makro & Regulasi
7. **Suku bunga bank sentral (The Fed)** — kebijakan moneter global
8. **Inflasi & kekuatan USD (DXY)** — daya beli & tekanan risk assets
9. **Regulasi, pajak & kebijakan pemerintah** — kepatuhan & akses pasar
10. **Geopolitik & krisis perbankan** — shock likuiditas & safe-haven flows

### Institusi & Likuiditas
11. **Net inflow/outflow Spot ETF & institusi** — arus dana terstruktur
12. **Adopsi korporasi & negara** — treasury, legal tender, partnership
13. **Aktivitas whale & exchange inflow/outflow** — distribusi & tekanan jual/beli besar
14. **Minting & suplai stablecoin (USDT, USDC)** — proxy likuiditas on-ramp
15. **Listing di bursa utama** — akses retail & volume baru

### Derivatif, Psikologi & Ekosistem
16. **Likuidasi leverage & open interest** — crowding & cascade risk
17. **Funding rate pasar futures** — bias long/short spekulatif
18. **Sentimen media, FOMO & FUD (Fear & Greed Index)** — ekstrem psikologi
19. **Hack, eksploitasi & kegagalan protokol** — risk event & contagion
20. **Adopsi ekosistem, pengguna aktif & TVL** — fundamental utility on-chain

### Cara dipakai di produk
- Setiap sinyal menyimpan **breakdown faktor** (bias + note + weight).
- Faktor yang tidak material untuk setup tersebut boleh ditandai **neutral** dengan alasan singkat — bukan diabaikan diam-diam.
- Entry / SL / TP harus konsisten dengan bobot faktor yang dominan (bukan chart-only).
- Semi-otomatis (3B): data/API boleh mengisi kandidat & metrik; keputusan publish tetap menghormati 20 faktor.

---

## Target strategi

### Tujuan produk
| Target | Keterangan |
|--------|------------|
| Publik | 100% tanpa login (2A) |
| Fokus aset | **Markets: top 1.000** berdasarkan market cap; **Signals: watchlist 18 aset** |
| Output sinyal | **Entry · Stop Loss · Take Profit** (bisa multi-TP) |
| Metodologi | Wajib 20 faktor + teknikal / orderflow sebagai konfirmasi |
| Input | Semi-otomatis dari data, free-tier (3B) |
| Transparansi | Breakdown faktor, confidence, R:R, timeframe |
| Harga live | Entry vs pasar (Binance → CoinGecko) |
| Budget | **Rp 0** |
| Design | **anti-ai-website skill** — bukan template AI |
| Bisnis di README | Tidak ada (5A) |

### Target kualitas sinyal
- Tidak ada sinyal “entry only dari chart” tanpa konteks 20 faktor.
- Confidence mencerminkan alignment faktor.
- Status: `active` → `hit_tp` / `hit_sl` / `expired`.
- Disclaimer selalu terlihat.

### Target teknis / infrastruktur
| Layer | Target |
|-------|--------|
| Frontend | Next.js 15 App Router, TypeScript, Tailwind |
| Design system | anti-ai-website (human, sharp, data-dense) |
| Animasi | GSAP, Motion, Lenis |
| Data sinyal | GitHub data repo (JSON terversi) + GitHub Actions writer |
| Input / pipeline | Semi-otomatis + free-tier APIs |
| Harga | Binance (utama), CoinGecko (fallback) |
| Hosting | Vercel |
| Domain | rzzlab.xyz (+ www) |
| Deploy | Git push → production |

### Roadmap arah
1. **MVP** — feed + detail + live price + GitHub data repo, UI anti-AI  
2. **Data** — schema 20 faktor dan watchlist 18 aset untuk sinyal; Markets mengambil top 1.000 CoinGecko lewat empat halaman @ 250 aset
3. **Pipeline semi-otomatis** — kandidat sinyal dari data publik (rate-limit safe)  
4. **`/method`** — mirror penuh 20 faktor (4A)  
5. **Opsional** — filter pair, riwayat closed (tetap publik, tanpa paywall)

---

## Struktur web

### Peta halaman (URL)
```
/                     → Ringkasan pasar dan sinyal
/signals              → Feed sinyal aktif + filter
/signals/[id]         → Detail sinyal + full factor breakdown
/markets              → Universe Markets hingga 1.000 aset
/history              → Riwayat sinyal
/method               → Mirror penuh 20 faktor (sama dengan README)
```

### Tree repo lengkap
```
rzzlab/
├── .env.example
├── .gitignore
├── README.md                 # Sumber kebenaran arah produk
├── package.json
├── next.config.ts
├── tsconfig.json
├── postcss.config.mjs
├── tailwind.config.ts
├── src/
│   ├── app/
│   ├── components/
│   └── lib/
└── scripts/
```

### Root — konfigurasi
| File | Fungsi |
|------|--------|
| `package.json` | Dependensi & script |
| `next.config.ts` | Next.js |
| `tsconfig.json` | TS + alias `@/` → `src/` |
| `tailwind.config.ts` | Tema dark, signal-long/short |
| `postcss.config.mjs` | Tailwind pipeline |
| `.env.example` | GitHub data repo, CoinGecko, Binance |
| `.gitignore` | node_modules, .env.local, build |
| `README.md` | Keputusan, 20 faktor, struktur, stack |

### `src/app/` — halaman
```
src/app/
├── layout.tsx
├── globals.css
├── page.tsx                 → / (ringkasan)
├── signals/page.tsx         → /signals (feed sinyal aktif)
├── signals/[id]/page.tsx    → /signals/:id
├── markets/page.tsx         → /markets (hingga 1.000 aset)
├── history/page.tsx         → /history
├── method/page.tsx          → /method (4A: full 20 faktor)
└── api/markets/route.ts     → /api/markets
```

### `src/components/`
```
Header.tsx | SignalCard.tsx | FactorBadge.tsx | SmoothScroll.tsx
```

### `src/lib/`
```
types.ts | utils.ts | signals.ts | signals-schema.ts | signals-repository.ts | mock-signals.ts
binance.ts | coingecko.ts | prices.ts
```

### `scripts/`
```
update-status.ts | run-pipeline.ts | seed-data.ts
```

### Repo data terpisah
```
rzzroza/rzzlab-data
├── data/signals.json                 # sumber data publik (schema v1)
└── .github/workflows/update-signals.yml  # job status/pipeline + commit
```

### Alur data
```
[GitHub data repo JSON] → getSignalsSnapshot → UI
[GitHub Actions job] → update-status / pipeline → commit data/signals.json
[Binance → CoinGecko] → getLivePrices → harga + vs entry
[Pipeline data semi-auto] → kandidat + metrik faktor (3B, free-tier)
```

Data repo bersifat publik karena sinyal situs memang publik. Aplikasi membaca
`raw.githubusercontent.com` tanpa token; job menulis lewat checkout + `GITHUB_TOKEN`
di repo data. Tidak ada service-role key atau Supabase yang dipakai.

### Prinsip UI (anti-ai-website skill)
- Dark trading-desk, tipografi tegas, data-dense
- Hierarki: **Entry > SL > TP**, lalu thesis & faktor
- Dilarang: hero generik, gradient ungu klise, Inter default stack, “features + pricing + CTA” template
- Animasi GSAP / Motion / Lenis — halus, fungsional

### Di luar scope (sengaja)
- Auth / member (bertentangan 2A)
- Paywall / monetisasi di docs (5A)
- Bot entry tanpa kerangka 20 faktor

---

## Stack
- Next.js 15 + Tailwind
- GSAP + Motion + Lenis
- GitHub data repo (`rzzroza/rzzlab-data`) + GitHub Actions
- Binance (harga utama) + CoinGecko (fallback)
- Vercel + **rzzlab.xyz**
- Design: **anti-ai-website skill**

## Live prices
1. Binance spot `*/USDT` — cache ~15s  
2. CoinGecko — fallback  

Env opsional:
```
SIGNALS_DATA_REPO=rzzroza/rzzlab-data
SIGNALS_DATA_BRANCH=main
SIGNALS_DATA_PATH=data/signals.json
COINGECKO_API_KEY=
BINANCE_API_BASE=https://data-api.binance.vision
```

`GITHUB_DATA_TOKEN` hanya diperlukan bila ingin menulis langsung dari Vercel
(fine-grained PAT, Contents: Read and write pada data repo). Dengan workflow
GitHub Actions, token ini tidak diperlukan di Vercel.

## Local
```bash
npm install
cp .env.example .env.local
npm run dev
```

Untuk memakai salinan data lokal:
```bash
SIGNALS_DATA_FILE=/path/ke/rzzlab-data/data/signals.json npm run dev
```

## Setup production
1. Connect `rzzroza/rzzlab` → Vercel **rzzlab**
2. Buat/seed `rzzroza/rzzlab-data` dan aktifkan workflow `update-signals.yml`
3. Pastikan env Supabase lama dihapus dari Vercel; redeploy
4. Domain `rzzlab.xyz` / `www`

### Batas yang perlu diketahui
- Ini penyimpanan JSON terversi untuk data kecil, bukan database transaksional
  berkapasitas tinggi. Setiap perubahan menghasilkan satu commit.
- GitHub Actions dapat tertunda/melewatkan jadwal saat beban tinggi; commit
  hanya dibuat bila data berubah.
- Jangan simpan rahasia di repo data. Data repo bersifat publik.

## Disclaimer
Sinyal informatif / edukatif. Bukan saran investasi. Trading crypto berisiko tinggi.
