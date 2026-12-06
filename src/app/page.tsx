import type { Metadata } from "next";
import Link from "next/link";
import { DataStatusBanner } from "@/components/DataStatusBanner";
import { Header } from "@/components/Header";
import { getSignalsSnapshot } from "@/lib/signals";
import { MARKET_ASSET_LIMIT } from "@/lib/market-config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "rzzLAB — Crypto Market & Signals",
  description:
    "Ringkasan pasar crypto, sinyal aktif, dan metodologi analisis rzzLAB.",
};

export default async function HomePage() {
  const snapshot = await getSignalsSnapshot();
  const activeCount =
    snapshot.source === "unavailable"
      ? "—"
      : snapshot.signals.filter((signal) => signal.status === "active").length;

  return (
    <>
      <Header />
      <main
        id="main-content"
        className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10"
      >
        <section className="mb-8 border-b border-base-700 pb-8">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-signal-long">
            rzzLAB / public crypto monitor
          </p>
          <h1 className="page-title mt-3 max-w-3xl">
            Pantau pasar dan sinyal dalam satu tempat.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-300 sm:text-base">
            Markets memantau hingga {MARKET_ASSET_LIMIT.toLocaleString("id-ID")} aset teratas berdasarkan market cap. Selector dry-run memilih 15 aset bila seluruh filter terpenuhi, tetapi belum membuat atau memublikasikan sinyal. Daftar pengecualian stablecoin belum lengkap.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/signals"
              className="inline-flex min-h-11 items-center justify-center rounded-md bg-signal-long px-4 text-sm font-semibold text-base-900 transition-colors hover:bg-lime-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal-long"
            >
              Buka sinyal aktif
              <span className="ml-2 rounded bg-base-900/10 px-1.5 py-0.5 font-mono text-xs">
                {activeCount}
              </span>
            </Link>
            <Link
              href="/markets"
              className="inline-flex min-h-11 items-center justify-center rounded-md border border-base-600 px-4 text-sm font-medium text-ink-100 transition-colors hover:border-signal-long/60 hover:bg-base-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal-long"
            >
              Jelajahi Markets
            </Link>
          </div>
        </section>

        <DataStatusBanner
          source={snapshot.source}
          updatedAt={snapshot.updatedAt}
        />

        <section aria-label="Ringkasan rzzLAB" className="grid gap-4 sm:grid-cols-3">
          <Link
            href="/signals"
            className="group rounded-lg border border-base-700 bg-base-800/40 p-5 transition-colors hover:border-signal-long/50 hover:bg-base-800/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal-long"
          >
            <p className="font-mono text-[11px] uppercase tracking-wider text-ink-400">
              01 / Sinyal aktif
            </p>
            <p className="mt-3 font-mono text-3xl font-semibold text-signal-long">
              {activeCount}
            </p>
            <p className="mt-2 text-sm text-ink-300">
              Jumlah setup aktif yang tersedia pada feed data. Pipeline saat ini tidak membuat sinyal.
            </p>
            <p className="mt-5 text-sm font-medium text-ink-100 group-hover:text-signal-long">
              Buka halaman sinyal <span aria-hidden="true">→</span>
            </p>
          </Link>

          <Link
            href="/markets"
            className="group rounded-lg border border-base-700 bg-base-800/40 p-5 transition-colors hover:border-signal-long/50 hover:bg-base-800/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal-long"
          >
            <p className="font-mono text-[11px] uppercase tracking-wider text-ink-400">
              02 / Universe pasar
            </p>
            <p className="mt-3 font-mono text-3xl font-semibold text-ink-100">
              {MARKET_ASSET_LIMIT.toLocaleString("id-ID")} <span className="text-base font-normal text-ink-400">aset</span>
            </p>
            <p className="mt-2 text-sm text-ink-300">
              Harga, perubahan, kapitalisasi, volume, dan suplai dari snapshot provider.
            </p>
            <p className="mt-5 text-sm font-medium text-ink-100 group-hover:text-signal-long">
              Buka Markets <span aria-hidden="true">→</span>
            </p>
          </Link>

          <Link
            href="/method"
            className="group rounded-lg border border-base-700 bg-base-800/40 p-5 transition-colors hover:border-signal-long/50 hover:bg-base-800/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal-long"
          >
            <p className="font-mono text-[11px] uppercase tracking-wider text-ink-400">
              03 / Metodologi
            </p>
            <p className="mt-3 font-mono text-3xl font-semibold text-ink-100">
              20 <span className="text-base font-normal text-ink-400">faktor</span>
            </p>
            <p className="mt-2 text-sm text-ink-300">
              Kerangka analisis dan batasan skor heuristik dijelaskan terbuka.
            </p>
            <p className="mt-5 text-sm font-medium text-ink-100 group-hover:text-signal-long">
              Pelajari metode <span aria-hidden="true">→</span>
            </p>
          </Link>
        </section>

        <section className="mt-8 flex flex-col gap-3 border-t border-base-700 pt-5 text-sm text-ink-400 sm:flex-row sm:items-center sm:justify-between">
          <p>
            Markets mencakup hingga {MARKET_ASSET_LIMIT.toLocaleString("id-ID")} aset. Selector memilih 15 aset hanya jika semua filter lolos; hasilnya tetap dry-run dan tidak menjadi sinyal.
          </p>
          <Link
            href="/history"
            className="min-h-11 shrink-0 text-ink-200 underline decoration-base-600 underline-offset-4 hover:text-signal-long focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal-long"
          >
            Lihat riwayat sinyal
          </Link>
        </section>
      </main>
    </>
  );
}
