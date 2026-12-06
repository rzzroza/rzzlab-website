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
            Ini adalah kerangka 20 faktor untuk trigger sinyal, bukan klaim bahwa seluruh datanya sudah tersedia atau tervalidasi. Pipeline saat ini hanya memilih 15 aset sebagai dry-run. Pipeline belum membentuk atau memublikasikan entry.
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
                Data Faktor Wajib
              </strong>
              Setiap indikator wajib memerlukan sumber, waktu observasi, unit, cakupan, dan aturan freshness yang dapat diperiksa. Pipeline belum membuat breakdown faktor untuk kandidat otomatis.
            </div>
            <div className="rounded-lg border border-base-700/60 bg-base-900/50 p-4">
              <strong className="text-ink-100 block mb-1">
                Netral Bukan Diabaikan
              </strong>
              Faktor yang tidak berlaku perlu ditandai secara eksplisit. Data yang hilang atau stale tidak boleh dianggap netral dan harus mengikuti aturan abstain.
            </div>
            <div className="rounded-lg border border-base-700/60 bg-base-900/50 p-4">
              <strong className="text-ink-100 block mb-1">
                Konsistensi Risk Level (SL / TP)
              </strong>
              Entry, Stop Loss, dan Take Profit hanya dapat dibentuk setelah trigger serta gate berbasis candle divalidasi. Pipeline saat ini tidak menghasilkan level tersebut.
            </div>
            <div className="rounded-lg border border-base-700/60 bg-base-900/50 p-4">
              <strong className="text-ink-100 block mb-1">
                Status Pipeline
              </strong>
              Selector mengambil 15 aset dari snapshot top-1.000 untuk dry-run. Selector tidak menghitung trigger 20 faktor, membuat kandidat, atau memublikasikan sinyal.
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
              <div className="text-ink-400 text-[11px]">bullish = +1, neutral = 0, bearish = -1</div>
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
            Skor ini bersifat heuristik dan bukan probabilitas menang terkalibrasi. Selector pipeline hanya berjalan sebagai dry-run, tidak membuat kandidat entry, dan selalu menolak publikasi.
          </p>
        </section>

        {/* Target & Disclaimer */}
        <div className="mt-10 rounded-lg border border-base-700/70 bg-base-900/60 p-4 font-mono text-xs text-ink-400">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-base-800 pb-3 text-ink-300">
            <span>Markets: hingga {MARKET_ASSET_LIMIT.toLocaleString("id-ID")} aset teratas</span>
            <span>Pipeline sinyal: dry-run, publikasi nonaktif</span>
            <span>Akses: 100% Publik (Tanpa Login)</span>
            <span>Kuota API mengikuti aturan provider</span>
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
