import type { Metadata } from "next";
import Link from "next/link";
import { DataStatusBanner, dataSourceLabel } from "@/components/DataStatusBanner";
import { Header } from "@/components/Header";
import { SignalCard } from "@/components/SignalCard";
import { getLiveFearAndGreed } from "@/lib/evaluator";
import { getLivePrices } from "@/lib/prices";
import { getSignalsSnapshot } from "@/lib/signals";
import { MARKET_ASSET_LIMIT } from "@/lib/market-config";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Signals | rzzLAB",
  description:
    `Feed sinyal publik rzzLAB. Selector 15 aset dari Markets masih dry-run dan tidak membuat atau memublikasikan setup otomatis. Markets mencakup hingga ${MARKET_ASSET_LIMIT.toLocaleString("id-ID")} aset teratas.`,
};

export default async function SignalsPage({
  searchParams,
}: {
  searchParams?: Promise<{ tab?: string }>;
}) {
  const { tab = "all" } = (await searchParams) ?? {};
  const snapshot = await getSignalsSnapshot();
  const allActive = snapshot.signals.filter((signal) => signal.status === "active");

  const active =
    tab === "btc"
      ? allActive.filter((signal) => signal.symbol.toUpperCase() === "BTC")
      : tab === "majors"
        ? allActive.filter((signal) =>
            ["ETH", "SOL", "BNB"].includes(signal.symbol.toUpperCase())
          )
        : allActive;

  const [prices, fng] = await Promise.all([
    getLivePrices(allActive.map((signal) => signal.symbol)),
    getLiveFearAndGreed(),
  ]);
  const hasLive = Object.keys(prices).length > 0;
  const sources = new Set(
    Object.values(prices).map((price) => price.source).filter(Boolean)
  );
  const sourceLabel =
    sources.size === 0
      ? null
      : sources.has("binance") && sources.has("coingecko")
        ? "Binance + CoinGecko"
        : sources.has("binance")
          ? "Binance"
          : "CoinGecko";

  return (
    <>
      <Header />
      <main
        id="main-content"
        className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10"
      >
        <section className="mb-8 max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-signal-long">
            Signals / 01
          </p>
          <h1 className="page-title mt-3">Active signals</h1>
          <p className="mt-2 text-ink-300">
            Feed ini menampilkan snapshot sinyal yang tersedia. Selector pipeline memilih 15 aset untuk dry-run, tetapi tidak menghasilkan setup. Markets terpisah memantau hingga {MARKET_ASSET_LIMIT.toLocaleString("id-ID")} aset teratas.
          </p>
          <p className="mt-1 text-sm text-ink-400">
            Bukan saran keuangan. Selalu kelola risiko sendiri.
          </p>
          <p className="mt-1 text-xs text-ink-500">
            Harga adalah snapshot dari provider dan dapat tertinggal; bukan tick real-time.
          </p>
        </section>

        <DataStatusBanner
          source={snapshot.source}
          updatedAt={snapshot.updatedAt}
        />

        {fng && (
          <div
            className={cn(
              "mb-6 flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 font-mono text-xs",
              fng.value <= 25
                ? "border-signal-long/30 bg-signal-long/5 text-signal-long"
                : fng.value >= 75
                  ? "border-signal-short/30 bg-signal-short/5 text-signal-short"
                  : "border-base-700 bg-base-800/50 text-ink-300"
            )}
          >
            <span className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
              Fear &amp; Greed Index · {fng.value} · {fng.classification}
            </span>
            <span className="text-right text-ink-500">
              BTC Crypto · Alternative.me
            </span>
          </div>
        )}

        <div className="mb-6 flex flex-wrap items-center gap-2 text-sm">
          <Link
            href="/signals?tab=all"
            className={cn(
              "min-h-11 rounded-full px-3 py-2 font-medium transition-colors",
              tab === "all"
                ? "bg-base-700 text-ink-100"
                : "text-ink-400 hover:bg-base-800 hover:text-ink-200"
            )}
          >
            All
          </Link>
          <Link
            href="/signals?tab=btc"
            className={cn(
              "min-h-11 rounded-full px-3 py-2 font-medium transition-colors",
              tab === "btc"
                ? "bg-base-700 text-ink-100"
                : "text-ink-400 hover:bg-base-800 hover:text-ink-200"
            )}
          >
            BTC
          </Link>
          <Link
            href="/signals?tab=majors"
            className={cn(
              "min-h-11 rounded-full px-3 py-2 font-medium transition-colors",
              tab === "majors"
                ? "bg-base-700 text-ink-100"
                : "text-ink-400 hover:bg-base-800 hover:text-ink-200"
            )}
          >
            Majors
          </Link>

          <span className="ml-auto flex items-center gap-2 font-mono text-xs text-ink-400">
            <span>{snapshot.source === "unavailable" ? "—" : `${active.length} active`}</span>
            {hasLive && (
              <span className="rounded bg-signal-long/15 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-signal-long">
                snapshot harga
              </span>
            )}
            {snapshot.source === "mock" && (
              <span className="rounded bg-base-700 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-ink-300">
                mock signals
              </span>
            )}
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {active.map((signal, index) => (
            <SignalCard
              key={signal.id}
              signal={signal}
              index={index}
              live={prices[signal.symbol.toUpperCase()] ?? null}
            />
          ))}
        </div>

        {active.length === 0 && (
          <p className="py-16 text-center text-ink-400">
            {snapshot.source === "unavailable"
              ? "Data sinyal tidak tersedia. Coba beberapa saat lagi."
              : "Belum ada sinyal aktif untuk kategori ini."}
          </p>
        )}

        <footer className="mt-16 border-t border-base-700 pt-8 text-center text-sm text-ink-400">
          <p>rzzLAB · public signals</p>
          <p className="mt-1">
            Harga: {sourceLabel ?? "—"}
            {" · Sinyal: "}
            {dataSourceLabel(snapshot.source)}
            {snapshot.updatedAt
              ? ` · data ${new Date(snapshot.updatedAt).toLocaleString("id-ID")}`
              : ""}
          </p>
        </footer>
      </main>
    </>
  );
}
