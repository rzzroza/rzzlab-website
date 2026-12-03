import { Header } from "@/components/Header";
import { FACTOR_CATEGORIES, MANDATORY_FACTORS } from "@/lib/types";
import { MARKET_ASSET_LIMIT } from "@/lib/market-config";

export default function MethodPage() {
  return (
    <>
      <Header />
      <main id="main-content" className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        {/* Title & Philosophy */}
        <div className="border-b border-base-700 pb-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-base-700 bg-base-800/60 px-3 py-1 font-mono text-xs text-ink-300">
            <span className="h-1.5 w-1.5 rounded-full bg-signal-long animate-pulse" />
            Metodologi Analisis
          </div>
          <h1 className="page-title mt-4">
            20 Faktor Wajib Analisis
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-300 sm:text-base">
            Setiap sinyal entry di <strong className="text-ink-100">rzzLAB</strong>{" "}
            wajib dibentuk dari kerangka 20 faktor pergerakan pasar di bawah ini.
            Tidak ada sinyal yang dipublikasikan hanya berdasarkan chart teknikal
            semata tanpa mempertimbangkan gambaran makro, suplai, likuiditas, dan
            psikologi pasar.
          </p>
        </div>

        {/* 20 Factors Grid grouped by 4 categories */}
        <div className="mt-10 space-y-12">
          {FACTOR_CATEGORIES.map((category, catIndex) => {
            const factors = MANDATORY_FACTORS.filter(
              (f) => f.category === category
            );
            return (
              <section key={category} className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded border border-base-600 bg-base-850 font-mono text-xs font-semibold text-ink-200">
                    {catIndex + 1}
                  </span>
                  <h2 className="font-mono text-base font-semibold tracking-tight text-ink-100 uppercase">
                    {category}
                  </h2>
                  <span className="h-px flex-1 bg-base-750/70" />
                  <span className="font-mono text-xs text-ink-400">
                    {factors.length} faktor
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {factors.map((f) => (
                    <div
                      key={f.key}
                      className="group rounded-lg border border-base-700/80 bg-base-800/40 p-4 transition-colors hover:border-base-600 hover:bg-base-800/70"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-medium text-ink-400">
                            #{String(f.num).padStart(2, "0")}
                          </span>
                          <h3 className="font-medium text-ink-100 text-sm">
                            {f.label}
                          </h3>
                        </div>
                        <span className="font-mono text-[10px] text-ink-400 uppercase tracking-wider">
                          {f.key}
                        </span>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-ink-300">
                        {f.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>

        {/* Cara Dipakai di Produk */}
        <section className="mt-14 rounded-xl border border-base-700 bg-base-800/30 p-6">
          <h2 className="font-mono text-base font-semibold text-ink-100">
            Cara 20 Faktor Diterapkan pada Sinyal
          </h2>
          <div className="mt-4 grid gap-4 text-xs leading-relaxed text-ink-300 sm:grid-cols-2">
            <div className="rounded-lg border border-base-700/60 bg-base-900/50 p-4">
              <strong className="text-ink-100 block mb-1">
                Breakdown Faktor Transparan
              </strong>
              Setiap sinyal entry menyimpan bobot (weight), arah bias (bullish /
              bearish / neutral), dan catatan singkat evaluasi per faktor.
            </div>
            <div className="rounded-lg border border-base-700/60 bg-base-900/50 p-4">
              <strong className="text-ink-100 block mb-1">
                Netral Bukan Diabaikan
              </strong>
              Faktor yang tidak material untuk setup tertentu tetap ditandai{" "}
              <span className="text-signal-neutral font-mono">neutral</span>{" "}
              beserta alasannya, bukan diabaikan diam-diam.
            </div>
            <div className="rounded-lg border border-base-700/60 bg-base-900/50 p-4">
              <strong className="text-ink-100 block mb-1">
                Konsistensi Risk Level (SL / TP)
              </strong>
              Level Entry, Stop Loss, dan Take Profit wajib rasional terhadap
              bobot faktor yang dominan serta didukung konfirmasi teknikal &amp;
              orderflow.
            </div>
            <div className="rounded-lg border border-base-700/60 bg-base-900/50 p-4">
              <strong className="text-ink-100 block mb-1">
                Semi-Otomatis (Keputusan 3B)
              </strong>
              Pipeline data publik membantu menyaring kandidat &amp; metrik secara
              efisien dalam batas free-tier, dengan verifikasi akhir tetap
              mengacu ke 20 faktor.
            </div>
          </div>
        </section>

        {/* Skor heuristik; bukan estimasi probabilitas */}
        <section className="mt-10 rounded-xl border border-accent/20 bg-accent/5 p-6">
          <h2 className="font-mono text-base font-semibold text-ink-100">
            Skor Konfluensi Heuristik (Bukan Win Rate)
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-300">
            Nilai ini adalah <strong className="text-ink-100">skor internal deterministik</strong> dari bias
            dan bobot faktor; bukan probabilitas menang, bukan hasil backtest/kalibrasi, dan bukan
            rekomendasi entry atau ukuran posisi. Sebagian faktor menggunakan proxy atau asumsi statis,
            sehingga belum membuktikan adanya keunggulan statistik.
          </p>

          {/* Formula */}
          <div className="mt-5 rounded-lg border border-base-700 bg-base-900/70 p-4 font-mono text-xs">
            <div className="mb-2 text-ink-400 uppercase tracking-wider">Formula internal yang belum tervalidasi</div>
            <div className="text-ink-200 leading-loose">
              <div>Skor = Σ(bias_value × weight) / Σ(weight)</div>
              <div className="text-ink-400 text-[11px]">— bullish = +1, neutral = 0, bearish = -1</div>
              <div className="mt-2">Indeks alignment = min(95, 50 + |skor| × 40 + kategori_sejalan × 2)</div>
            </div>
          </div>

          {/* Range tabel */}
          <div className="mt-5 grid grid-cols-1 gap-3 text-center font-mono text-xs sm:grid-cols-3">
            <div className="rounded-lg border border-signal-long/30 bg-signal-long/5 p-3">
              <div className="text-signal-long font-semibold text-sm">≥ 75 poin</div>
              <div className="mt-1 text-ink-300">Alignment internal kuat</div>
              <div className="mt-1 text-ink-500 text-[10px]">Bukan rekomendasi entry</div>
            </div>
            <div className="rounded-lg border border-yellow-500/30 bg-yellow-500/5 p-3">
              <div className="text-yellow-400 font-semibold text-sm">65–74 poin</div>
              <div className="mt-1 text-ink-300">Alignment internal moderat</div>
              <div className="mt-1 text-ink-500 text-[10px]">Bukan aturan ukuran posisi</div>
            </div>
            <div className="rounded-lg border border-signal-short/30 bg-signal-short/5 p-3">
              <div className="text-signal-short font-semibold text-sm">&lt; 65 poin</div>
              <div className="mt-1 text-ink-300">Alignment internal rendah</div>
              <div className="mt-1 text-ink-500 text-[10px]">Bukan instruksi trading</div>
            </div>
          </div>

          <p className="mt-4 font-mono text-[11px] text-ink-500">
            Pipeline tetap dry-run secara default; publikasi memerlukan pemicu eksplisit. Filter kandidat
            masih memakai skor heuristik internal, tetapi tidak ada klaim probabilitas atau kalibrasi
            out-of-sample; skor bukan peluang menang.
          </p>
        </section>

        {/* Target & Disclaimer */}
        <div className="mt-10 rounded-lg border border-base-700/70 bg-base-900/60 p-4 font-mono text-xs text-ink-400">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-base-800 pb-3 text-ink-300">
            <span>Markets: hingga {MARKET_ASSET_LIMIT.toLocaleString("id-ID")} aset teratas</span>
            <span>Generator sinyal: watchlist 18 aset</span>
            <span>Akses: 100% Publik (Tanpa Login)</span>
            <span>Budget: Rp 0 (Free-tier stack)</span>
          </div>
          <p className="mt-3 leading-relaxed">
            <strong className="text-ink-200">Disclaimer:</strong> Semua sinyal
            dan analisis di rzzLAB bersifat edukatif & informatif, bukan nasihat
            keuangan atau ajakan investasi. Perdagangan aset crypto memiliki
            risiko volatilitas tinggi. Selalu kelola risiko dan ukuran posisi Anda
            secara mandiri.
          </p>
        </div>
      </main>
    </>
  );
}
