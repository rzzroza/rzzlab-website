import Link from "next/link";
import { DataStatusBanner, dataSourceLabel } from "@/components/DataStatusBanner";
import { Header } from "@/components/Header";
import { SignalCard } from "@/components/SignalCard";
import { getLiveFearAndGreed } from "@/lib/evaluator";
import { getLivePrices } from "@/lib/prices";
import { getSignalsSnapshot } from "@/lib/signals";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams?: Promise<{ tab?: string }>;
}) {
  const { tab = "all" } = (await searchParams) ?? {};
  const snapshot = await getSignalsSnapshot();
  const allActive = snapshot.signals.filter((signal) => signal.status === "active");

  const active =
    tab === "btc"
      ? allActive.filter((s) => s.symbol.toUpperCase() === "BTC")
      : tab === "majors"
        ? allActive.filter((s) =>
            ["ETH", "SOL", "BNB"].includes(s.symbol.toUpperCase())
          )
        : allActive;

  const [prices, fng] = await Promise.all([
    getLivePrices(allActive.map((s) => s.symbol)),
    getLiveFearAndGreed(),
  ]);
  const hasLive = Object.keys(prices).length > 0;
  const sources = new Set(
    Object.values(prices).map((p) => p.source).filter(Boolean)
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
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="mb-10 max-w-2xl">
          <h1 className="text-2xl font-semibold tracking-tight text-ink-100 sm:text-3xl">
            Active signals
          </h1>
          <p className="mt-2 text-ink-300">
            Sinyal untuk watchlist 18 aset berdasarkan kerangka 20 faktor.
            Markets terpisah memantau hingga 250 aset dan tidak membuat setup entry.
          </p>
          <p className="mt-1 text-sm text-ink-400">
            Bukan saran keuangan. Selalu kelola risiko sendiri.
          </p>
          <p className="mt-1 text-xs text-ink-500">
            Harga adalah snapshot dari provider dan dapat tertinggal; bukan tick real-time.
          </p>
        </section>

        <DataStatusBanner source={snapshot.source} updatedAt={snapshot.updatedAt} />

        {/* Fear & Greed Banner */}
        {fng && (
          <div
            className={cn(
              "mb-6 flex items-center justify-between rounded-lg border px-4 py-2.5 font-mono text-xs",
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
            <span className="text-ink-500">BTC Crypto · Alternative.me</span>
          </div>
        )}

        {/* Interactive Filter Tabs */}
        <div className="mb-6 flex flex-wrap items-center gap-2 text-sm">
          <Link
            href="/?tab=all"
            className={cn(
              "rounded-full px-3 py-1 font-medium transition-colors",
              tab === "all"
                ? "bg-base-700 text-ink-100"
                : "text-ink-400 hover:text-ink-200 hover:bg-base-800"
            )}
          >
            All
          </Link>
          <Link
            href="/?tab=btc"
            className={cn(
              "rounded-full px-3 py-1 font-medium transition-colors",
              tab === "btc"
                ? "bg-base-700 text-ink-100"
                : "text-ink-400 hover:text-ink-200 hover:bg-base-800"
            )}
          >
            BTC
          </Link>
          <Link
            href="/?tab=majors"
            className={cn(
              "rounded-full px-3 py-1 font-medium transition-colors",
              tab === "majors"
                ? "bg-base-700 text-ink-100"
                : "text-ink-400 hover:text-ink-200 hover:bg-base-800"
            )}
          >
            Majors
          </Link>

          <span className="ml-auto flex items-center gap-2 font-mono text-xs text-ink-400">
            <span>{active.length} active</span>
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
          {active.map((signal, i) => (
            <SignalCard
              key={signal.id}
              signal={signal}
              index={i}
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
