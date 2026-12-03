import Link from "next/link";
import { notFound } from "next/navigation";
import { DataStatusBanner } from "@/components/DataStatusBanner";
import { Header } from "@/components/Header";
import { FactorBadge } from "@/components/FactorBadge";
import { calculateConfluence } from "@/lib/evaluator";
import { getLivePrices } from "@/lib/prices";
import { getSignalsSnapshot } from "@/lib/signals";
import { FACTOR_CATEGORIES, MANDATORY_FACTORS } from "@/lib/types";
import { cn, displaySignalSummary, formatPrice, formatTimeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";

const defMap = new Map(MANDATORY_FACTORS.map((d) => [d.key, d]));

export default async function SignalDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const snapshot = await getSignalsSnapshot();
  const signal = snapshot.signals.find((candidate) => candidate.id === id);

  if (!signal && snapshot.source === "unavailable") {
    return (
      <>
        <Header />
        <main id="main-content" className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
          <DataStatusBanner source={snapshot.source} updatedAt={snapshot.updatedAt} />
          <p className="text-ink-300">Data sinyal tidak tersedia.</p>
          <Link href="/signals" className="mt-4 inline-block font-mono text-xs text-accent hover:underline">
            ← Kembali ke feed
          </Link>
        </main>
      </>
    );
  }

  if (!signal) notFound();

  const prices = await getLivePrices([signal.symbol]);
  const live = prices[signal.symbol.toUpperCase()];
  const isLong = signal.direction === "LONG";
  const pnlPercent =
    live && signal.entry
      ? isLong
        ? ((live.price - signal.entry) / signal.entry) * 100
        : ((signal.entry - live.price) / signal.entry) * 100
      : null;

  // Kalkulasi skor konfluensi heuristik; bukan estimasi probabilitas.
  const confluence = calculateConfluence(signal.factors);

  // Group factors by category
  const groupedFactors = FACTOR_CATEGORIES.map((cat) => ({
    category: cat,
    factors: signal.factors.filter((f) => {
      const def = defMap.get(f.key);
      return (f.category || def?.category) === cat;
    }),
  })).filter((g) => g.factors.length > 0);

  const uncategorized = signal.factors.filter((f) => {
    const def = defMap.get(f.key);
    return !f.category && !def?.category;
  });

  return (
      <>
        <Header />
      <main id="main-content" className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
        <DataStatusBanner source={snapshot.source} updatedAt={snapshot.updatedAt} />
        <Link
          href="/signals"
          className="mb-6 inline-flex items-center gap-1 font-mono text-xs text-ink-400 transition-colors hover:text-ink-200"
        >
          ← Kembali ke feed
        </Link>

        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className={cn(
                "flex h-14 w-14 items-center justify-center rounded-xl font-mono text-lg font-semibold",
                isLong
                  ? "bg-signal-long/15 text-signal-long"
                  : "bg-signal-short/15 text-signal-short"
              )}
            >
              {signal.symbol.slice(0, 3)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="page-title">
                  {signal.symbol}
                </h1>
                <span
                  className={cn(
                    "rounded px-2 py-0.5 font-mono text-xs font-medium uppercase tracking-wider",
                    isLong
                      ? "bg-signal-long/20 text-signal-long"
                      : "bg-signal-short/20 text-signal-short"
                  )}
                >
                  {signal.direction}
                </span>
              </div>
              <p className="text-ink-300">{signal.name}</p>
            </div>
          </div>
          <div className="text-right font-mono text-sm">
            {live ? (
              <>
                <div className="text-lg font-medium text-ink-100">
                  ${formatPrice(live.price)}
                </div>
                <div
                  className={cn(
                    "mt-0.5 text-xs",
                    live.change24h != null && live.change24h >= 0
                      ? "text-signal-long"
                      : "text-signal-short"
                  )}
                >
                  {live.change24h != null
                    ? `${live.change24h >= 0 ? "+" : ""}${live.change24h.toFixed(2)}% 24h`
                    : live.source ?? "quote tersedia"}
                </div>
                {pnlPercent != null && (
                  <div
                    className={cn(
                      "mt-1 text-xs",
                      pnlPercent >= 0
                        ? "text-signal-long"
                        : "text-signal-short"
                    )}
                  >
                    {pnlPercent >= 0 ? "+" : ""}
                    {pnlPercent.toFixed(2)}% vs entry
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="text-ink-400">{formatTimeAgo(signal.createdAt)}</div>
                <div className="mt-1 text-ink-200">
                  Skor heuristik {signal.confidence}/100
                </div>
              </>
            )}
          </div>
        </div>

        {/* Level Box Grid */}
        <section className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {live && (
            <div className="rounded-lg border border-accent/30 bg-accent/5 p-4">
              <div className="text-xs uppercase tracking-wider text-ink-400">
                Kutipan harga
              </div>
              <div className="mt-1 font-mono text-lg font-medium text-ink-100">
                ${formatPrice(live.price)}
              </div>
            </div>
          )}
          <div className="rounded-lg border border-base-700 bg-base-800/50 p-4">
            <div className="text-xs uppercase tracking-wider text-ink-400">Entry</div>
            <div className="mt-1 font-mono text-lg font-medium">
              {formatPrice(signal.entry)}
            </div>
          </div>
          <div className="rounded-lg border border-base-700 bg-base-800/50 p-4">
            <div className="text-xs uppercase tracking-wider text-ink-400">Stop Loss</div>
            <div className="mt-1 font-mono text-lg font-medium text-signal-short">
              {formatPrice(signal.stopLoss)}
            </div>
          </div>
          {signal.takeProfit.map((tp, i) => (
            <div
              key={i}
              className="rounded-lg border border-base-700 bg-base-800/50 p-4"
            >
              <div className="text-xs uppercase tracking-wider text-ink-400">
                TP{i + 1}
              </div>
              <div className="mt-1 font-mono text-lg font-medium text-signal-long">
                {formatPrice(tp)}
              </div>
            </div>
          ))}
        </section>

        {/* Meta badges */}
        <div className="mb-8 flex flex-wrap gap-6 font-mono text-sm text-ink-300">
          <span>TF {signal.timeframe}</span>
          <span title="Rasio nominal sebelum biaya dan slippage">R:R nominal {signal.riskReward.toFixed(1)}</span>
          <span className="capitalize">{signal.status}</span>
          <span title="Skor deterministik internal; bukan probabilitas menang terukur">Skor heuristik {signal.confidence}/100</span>
        </div>

        {/* Analisis Konfluensi */}
        <section className="mb-10 rounded-xl border border-base-700 bg-base-800/30 p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-mono text-sm font-semibold uppercase tracking-wider text-ink-300">
              Analisis Konfluensi
            </h2>
            <span className="rounded-full border border-base-700 px-3 py-1 font-mono text-xs text-ink-300">
              Indeks heuristik, bukan win rate
            </span>
          </div>

          <div className="mb-4 grid grid-cols-3 gap-3 text-center font-mono text-xs">
            <div className="rounded-lg bg-base-900/60 p-3">
              <div className="text-ink-400">Skor</div>
              <div
                className={cn(
                  "mt-1 text-base font-semibold",
                  confluence.score > 0 ? "text-signal-long" : confluence.score < 0 ? "text-signal-short" : "text-ink-300"
                )}
              >
                {confluence.score > 0 ? "+" : ""}
                {confluence.score.toFixed(2)}
              </div>
            </div>
            <div className="rounded-lg bg-base-900/60 p-3">
              <div className="text-ink-400">Kategori Sejalan</div>
              <div className="mt-1 text-base font-semibold text-ink-100">
                {confluence.alignedCategories}/4
              </div>
            </div>
            <div className="rounded-lg bg-base-900/60 p-3">
              <div className="text-ink-400">Indeks heuristik</div>
              <div className="mt-1 text-base font-semibold text-ink-100">
                {confluence.confidence}/100
              </div>
            </div>
          </div>

          {/* Category breakdown bars */}
          <div className="space-y-2">
            {Object.entries(confluence.categoryBreakdown).map(([cat, data]) => {
              const total = data.bullish + data.bearish + data.neutral;
              const bullPct = total > 0 ? (data.bullish / total) * 100 : 0;
              const bearPct = total > 0 ? (data.bearish / total) * 100 : 0;
              return (
                <div key={cat} className="flex items-center gap-3">
                  <span className="w-36 shrink-0 font-mono text-[11px] text-ink-400 truncate">
                    {cat}
                  </span>
                  <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-base-700">
                    <div
                      className="absolute left-0 top-0 h-full bg-signal-long/70"
                      style={{ width: `${bullPct}%` }}
                    />
                    <div
                      className="absolute right-0 top-0 h-full bg-signal-short/70"
                      style={{ width: `${bearPct}%` }}
                    />
                  </div>
                  <span className="w-20 shrink-0 font-mono text-[10px] text-ink-400 text-right">
                    {data.bullish}↑ {data.bearish}↓ {data.neutral}—
                  </span>
                </div>
              );
            })}
          </div>

          <p className="mt-4 font-mono text-[11px] text-ink-500">
            Indeks ini adalah skor deterministik internal, bukan win rate hasil observasi/backtest dan bukan peluang profit. Faktor proxy atau asumsi dapat saling berkorelasi; jangan gunakan skor ini sendiri untuk keputusan entry atau ukuran posisi.
          </p>
        </section>

        {/* Thesis section */}
        <section className="mb-10">
          <h2 className="mb-3 font-mono text-sm font-semibold uppercase tracking-wider text-ink-400">
            Thesis Analisis
          </h2>
          <p className="rounded-lg border border-base-700/80 bg-base-800/40 p-4 text-sm leading-relaxed text-ink-200 sm:text-base">
            {displaySignalSummary(signal.summary)}
          </p>
        </section>

        {/* Factor Breakdown by 20 Factors */}
        <section className="space-y-6">
          <div className="flex items-center justify-between border-b border-base-700 pb-3">
            <h2 className="font-mono text-sm font-semibold uppercase tracking-wider text-ink-300">
              Breakdown Faktor ({signal.factors.length} Terdaftar)
            </h2>
            <Link
              href="/method"
              className="font-mono text-xs text-accent hover:underline"
            >
              Lihat 20 Faktor Wajib →
            </Link>
          </div>

          {groupedFactors.length > 0 ? (
            <div className="space-y-8">
              {groupedFactors.map((g) => (
                <div key={g.category} className="space-y-3">
                  <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-400">
                    {g.category}
                  </h3>
                  <div className="space-y-2.5">
                    {g.factors.map((f) => {
                      const def = defMap.get(f.key);
                      return (
                        <div
                          key={f.key}
                          className="flex flex-col gap-2 rounded-lg border border-base-700/80 bg-base-800/40 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex items-center gap-2.5">
                            {def && (
                              <span className="font-mono text-[11px] text-ink-400">
                                #{String(def.num).padStart(2, "0")}
                              </span>
                            )}
                            <FactorBadge factor={f} />
                            <span className="font-mono text-[11px] text-ink-400">
                              w: {Math.round(f.weight * 100)}%
                            </span>
                          </div>
                          <p className="text-xs text-ink-300 sm:max-w-md sm:text-right">
                            {f.note}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}

              {uncategorized.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-400">
                    Konfirmasi Tambahan
                  </h3>
                  <div className="space-y-2.5">
                    {uncategorized.map((f) => (
                      <div
                        key={f.key}
                        className="flex flex-col gap-2 rounded-lg border border-base-700/80 bg-base-800/40 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex items-center gap-2.5">
                          <FactorBadge factor={f} />
                          <span className="font-mono text-[11px] text-ink-400">
                            w: {Math.round(f.weight * 100)}%
                          </span>
                        </div>
                        <p className="text-xs text-ink-300 sm:max-w-md sm:text-right">
                          {f.note}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : signal.factors.length > 0 ? (
            <div className="space-y-2.5">
              {signal.factors.map((f) => (
                <div
                  key={f.key}
                  className="flex flex-col gap-2 rounded-lg border border-base-700 bg-base-800/40 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-2.5">
                    <FactorBadge factor={f} />
                    <span className="font-mono text-xs text-ink-400">
                      weight {(f.weight * 100).toFixed(0)}%
                    </span>
                  </div>
                  <p className="text-sm text-ink-300 sm:max-w-md sm:text-right">
                    {f.note}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="rounded-lg border border-base-700 bg-base-800/40 p-4 text-sm text-ink-400">
              Breakdown faktor tidak tersedia untuk sinyal ini.
            </p>
          )}
        </section>

        <div className="mt-12 rounded-lg border border-base-700 bg-base-800/30 p-4 text-xs leading-relaxed text-ink-400">
          <strong className="text-ink-300">Disclaimer:</strong> Ini bukan saran
          investasi. Sinyal bersifat edukatif / informatif. Kutipan harga dari
          Binance (fallback CoinGecko) dapat memakai cache dan bukan tick real-time.
          R:R ditampilkan secara nominal sebelum biaya, spread, slippage, dan gap.
          Trading crypto berisiko tinggi. Selalu gunakan risk management mandiri.
        </div>
      </main>
    </>
  );
}
