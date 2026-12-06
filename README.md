# rzzLAB

Pemantau pasar kripto publik dengan feed sinyal terpisah. Markets mengambil hingga 1.000 aset teratas berdasarkan kapitalisasi pasar. Selector pipeline menyaring 15 aset untuk pemeriksaan dry-run, tetapi saat ini tidak membuat kandidat, level entry, atau sinyal.

## Status implementasi

| Bagian | Kondisi saat ini |
|---|---|
| Markets | Mengambil universe CoinGecko USD berdasarkan urutan kapitalisasi pasar, 4 halaman x 250 aset. |
| Selector watchlist | Memilih 15 aset hanya bila snapshot lengkap dan semua filter terpenuhi. Hasilnya untuk diagnostik dry-run, bukan sinyal. |
| Feed sinyal | Membaca snapshot JSON dari repo data terpisah. Sinyal yang sudah ada tidak dihapus oleh selector. |
| Faktor | Kerangka 20 faktor dipertahankan. Pipeline belum mengumpulkan dan memvalidasi semua faktor untuk entry. |
| Publikasi otomatis | Dinonaktifkan. Opsi `--publish` dan `PUBLISH=1` ditolak sebelum membaca snapshot. Tidak ada order trading. |
| Jadwal Actions | Pemeriksaan status TP/SL berjalan tiap 15 menit. Pipeline selector dijalankan dry-run tiap 6 jam, bukan scan entry. |
| Repository website | `rzzroza/rzzlab-website`, branch `main`, terhubung ke project Vercel `rzzlab-website`. Repo lama `rzzroza/rzzlab` bukan target perubahan. |
| Domain | `rzzlab.xyz` dan `www.rzzlab.xyz` tercatat sebagai domain production project website. |

## Pemilihan 15 aset

Pada setiap pemanggilan pipeline, kode mengambil empat halaman Markets CoinGecko dalam USD, masing-masing 250 aset. Snapshot harus memuat tepat 1.000 aset, rank 1 sampai 1.000 tanpa duplikasi atau celah, ID provider unik, metadata sumber yang sesuai, serta hash yang cocok dengan isinya.

Selector hanya memilih aset dengan simbol unik, volume 24 jam sekurangnya US$10 juta, timestamp quote tidak lebih lama dari 15 menit, dan timestamp snapshot tidak lebih lama dari 15 menit. Aset yang dikenal sebagai stablecoin dikecualikan melalui daftar ID dan simbol eksplisit. Daftar tersebut belum lengkap, jadi hasil selector belum menjamin klasifikasi stablecoin yang menyeluruh. Jika kurang dari 15 aset lolos, selector abstain dan tidak mengembalikan watchlist parsial.

Snapshot menyertakan versi `coingecko-top-1000-v1`, waktu pengambilan, jumlah halaman, status kelengkapan, dan SHA-256 sebagai identitas isi data. Selector tidak membuat kandidat, entry, stop loss, take profit, tidak menulis `data/signals.json`, dan tidak memublikasikan apa pun.

## Kerangka 20 faktor

Daftar berikut adalah kerangka trigger dan indikator rancangan untuk sistem sinyal. Indikator ini bukan bukti bahwa data sudah tersedia, diperbarui, berlisensi, tervalidasi, atau dipakai oleh pipeline saat ini.

### On-chain dan suplai

1. **Supply dan demand pasar spot:** signed spot flow 15 menit, imbalance order book, spread, depth, turnover, dan cakupan venue.
2. **Maximum supply Bitcoin:** cap konsensus, estimasi issuance kumulatif dan sisa suplai, dengan konfigurasi bersumber.
3. **Siklus Bitcoin halving:** tinggi blok, epoch, progres menuju halving, blok tersisa, dan subsidi blok.
4. **Biaya mining dan hash rate:** hash rate beserta window, difficulty, hashprice, biaya atau asumsi energi, dan status PoW/PoS.
5. **Burn, vesting, unlock, dan tokenomics:** jadwal serta jumlah unlock, circulating/total supply, gross issuance, gross burn, dan status finalitas.
6. **Upgrade jaringan dan hard fork:** chain, status proposal hingga aktivasi, waktu/tinggi blok efektif, dan sumber pengumuman.

### Makro dan regulasi

7. **Suku bunga bank sentral, termasuk Federal Reserve:** target range, effective rate, interest on reserve balances, dan tanggal efektif.
8. **Inflasi dan kekuatan dolar AS:** headline/core CPI dengan periode rujukan, ekspektasi inflasi, dan DXY. Broad-dollar index harus dilabeli sebagai proxy, bukan DXY.
9. **Regulasi, pajak, dan kebijakan pemerintah:** yurisdiksi, sumber, status proposal/final/berlaku/dicabut, dan tanggal efektif.
10. **Geopolitik dan risiko perbankan:** peristiwa bertanggal, actor/lokasi, indikator likuiditas dan perbankan sesuai cadence sumber.

### Institusi dan likuiditas

11. **Arus Spot ETF dan institusi:** holdings/as-of date, creation-redemption, arus bersih, serta cakupan fund dan periode.
12. **Adopsi korporasi dan negara:** holdings milik sendiri, jumlah unit, filing/pengumuman, dan status hukum yang berlaku.
13. **Aktivitas whale serta arus exchange:** inflow, outflow, netflow, transfer, dan whale ratio hanya dengan denominator valid.
14. **Penerbitan dan suplai stablecoin:** suplai beredar per chain, gross mint/burn, net issuance, serta pemisahan token bridge/wrapped.
15. **Listing dan status aset di bursa:** venue dan pair spot, status live/halt/delist, tahap listing, dan waktu pengumuman.

### Derivatif, psikologi, dan ekosistem

16. **Likuidasi dan open interest:** OI serta perubahan per venue/kontrak, long/short liquidation notional, interval, dan cakupan.
17. **Funding rate futures:** indicative dan settled rate, venue/kontrak, interval pembayaran, serta waktu settlement berikutnya.
18. **Sentimen media dan Fear & Greed:** index bertanggal, volume/sentiment sosial, aset yang dicakup, dan waktu publikasi.
19. **Insiden peretasan, exploit, dan kegagalan protokol:** status insiden, waktu kejadian/publikasi, sumber bukti, chain/protokol, dan aset terdampak.
20. **Aktivitas ekosistem, pengguna, dan TVL:** active addresses, transaksi, TVL, fees/revenue, definisi metrik, dan pemetaan aset ke chain/protokol.

Indikator spot, OI, funding, berita, listing, dan insiden tertentu mungkin cepat bila ingestion, timestamp, cakupan, freshness, dan lisensinya terbukti. Banyak faktor lain bersifat statis, harian, mingguan, bulanan, atau event-driven. Memindai tiap 15 menit tidak membuat sumber yang lambat menghasilkan pembacaan baru.

Sebelum sinyal otomatis dapat dipublikasikan, setiap faktor yang diwajibkan perlu memiliki sumber yang diizinkan, waktu observasi, unit, cakupan, aturan freshness, status data, serta perilaku saat datanya hilang atau tidak berlaku. Data stale atau tidak lengkap harus menyebabkan abstain, bukan diganti dengan nol, netral, atau nilai lama. Trigger entry, validasi candle, aturan SL/TP, lisensi redistribusi, serta pengujian out-of-sample juga belum disahkan.

## Skor dan batas penggunaan

Skor konfluensi atau confidence yang masih terlihat pada rekaman sinyal lama adalah skor heuristik deterministik. Skor tersebut bukan probabilitas keberhasilan terkalibrasi, bukan win rate, dan bukan ukuran posisi. Pipeline selector yang aktif tidak memakai skor tersebut untuk membuat atau memublikasikan entry.

rzzLAB hanya memublikasikan informasi. Sistem ini tidak melakukan trading, menempatkan order, atau mengelola dana. Konten bukan nasihat keuangan. Perdagangan aset kripto memiliki risiko kehilangan modal.

## Arsitektur

- Website: Next.js 15 App Router, TypeScript, Tailwind CSS.
- Markets: CoinGecko Markets API, 1.000 aset dalam empat halaman.
- Feed sinyal: file `data/signals.json` pada `rzzroza/rzzlab-data`.
- Workflow data: Actions di repo data membaca kode website dengan token baca-saja dan mengakses file data pada checkout Actions.
- Harga untuk sinyal yang sudah ada: Binance dengan fallback CoinGecko.
- Hosting: Vercel project `rzzlab-website`, domain production `rzzlab.xyz` dan `www.rzzlab.xyz`.

### Workflow repo data

File `.github/workflows/update-signals.yml` di `rzzroza/rzzlab-data` memeriksa lifecycle status sinyal setiap 15 menit. Jadwal kedua menjalankan `npm run job:pipeline` setiap 6 jam; job tersebut hanya mencetak hasil dry-run dan tidak menulis sinyal. Tidak ada workflow publisher aktif.

Secret `WEBSITE_REPO_READ_TOKEN` dipakai Actions untuk membaca repo website. Jangan menyalin atau memperluas hak token tersebut. Data repo menyimpan snapshot sinyal, sedangkan kode website permanen hanya di `rzzroza/rzzlab-website`.

### Halaman

- `/` ringkasan feed sinyal dan Markets.
- `/signals` feed sinyal aktif.
- `/signals/[id]` detail sinyal dan faktor yang tersimpan.
- `/markets` tabel aset Markets.
- `/history` riwayat sinyal.
- `/method` kerangka 20 faktor serta batasan skor.
- `/api/markets` endpoint data Markets.

## Konfigurasi lokal

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Variabel inti:

```text
SIGNALS_DATA_REPO=rzzroza/rzzlab-data
SIGNALS_DATA_BRANCH=main
SIGNALS_DATA_PATH=data/signals.json
COINGECKO_API_KEY=
BINANCE_API_BASE=https://data-api.binance.vision
```

`SIGNALS_DATA_URL` dapat mengarahkan pembacaan ke raw URL atau mirror khusus. `SIGNALS_ALLOW_MOCK=1` memaksa data contoh untuk preview UI dan tidak boleh dipakai untuk data produksi. `SIGNALS_DATA_FILE` dapat dipakai untuk membaca dan memperbarui salinan JSON lokal. Pembacaan publik memakai URL raw GitHub. `GITHUB_DATA_TOKEN` membuka jalur GitHub Contents API untuk operasi tulis langsung, tetapi pipeline saat ini tidak memakainya untuk publikasi. Jangan menambahkan token dengan izin write untuk mengaktifkan sistem sinyal lama.

## Pemeriksaan lokal

```bash
npm test
npm run typecheck
npm run build
npm run job:pipeline
```

`npm run job:pipeline` menjalankan selector dry-run dan mencetak metadata snapshot. Permintaan publish ditolak oleh guard fail-closed. Alias `job:pipeline:publish` telah dihapus.

## Deployment

Perubahan website harus masuk ke `rzzroza/rzzlab-website`, bukan repo `rzzroza/rzzlab`. Push ke branch `main` memicu deployment Vercel yang terhubung. Project lama tidak perlu dihapus atau dipindahkan. Deployment commit `c5b71d2` berstatus READY dan Vercel mengembalikan alias `rzzlab.xyz` serta `www.rzzlab.xyz`.

## Disclaimer

Informasi di rzzLAB bersifat edukatif dan informatif, bukan saran investasi atau ajakan untuk membeli atau menjual aset. Aset kripto sangat volatil. Selalu lakukan riset dan pengelolaan risiko secara mandiri.
