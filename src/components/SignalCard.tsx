"use client";

import Link from "next/link";
import { motion } from "motion/react";
import type { LivePrice, Signal } from "@/lib/types";
import { cn, displaySignalSummary, formatPrice, formatTimeAgo } from "@/lib/utils";
import { FactorBadge } from "./FactorBadge";

export function SignalCard({
  signal,
  index,
  live,
}: {
  signal: Signal;
  index: number;
  live?: LivePrice | null;
}) {
  const isLong = signal.direction === "LONG";
  const pnlPercent =
    live && signal.entry
      ? isLong
        ? ((live.price - signal.entry) / signal.entry) * 100
        : ((signal.entry - live.price) / signal.entry) * 100
      : null;

  const topFactors = [...signal.factors]
    .sort((a, b) => {
      if (a.bias !== "neutral" && b.bias === "neutral") return -1;
      if (a.bias === "neutral" && b.bias !== "neutral") return 1;
      return b.weight - a.weight;
    })
    .slice(0, 4);

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.06, ease: [0.22, 1, 0.36, 1] }}
      className="group relative overflow-hidden rounded-xl border border-base-700 bg-base-800/60 transition-colors hover:border-base-600 hover:bg-base-800"
    >
      <Link href={`/signals/${signal.id}`} className="block p-5 sm:p-6">
        {/* top row */}
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-lg font-mono text-sm font-semibold",
                isLong
                  ? "bg-signal-long/15 text-signal-long"
                  : "bg-signal-short/15 text-signal-short"
              )}
            >
              {signal.symbol.slice(0, 3)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold tracking-tight text-ink-100">
                  {signal.symbol}
                </h2>
                <span
                  className={cn(
                    "rounded px-1.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wider",
                    isLong
                      ? "bg-signal-long/20 text-signal-long"
                      : "bg-signal-short/20 text-signal-short"
                  )}
                >
                  {signal.direction}
                </span>
              </div>
              <p className="text-sm text-ink-300">{signal.name}</p>
            </div>
          </div>

          <div className="text-right">
            {live ? (
              <>
                <div className="font-mono text-sm font-medium text-ink-100">
                  ${formatPrice(live.price)}
                </div>
                <div
                  className={cn(
                    "mt-0.5 font-mono text-xs",
                    live.change24h != null && live.change24h >= 0
                      ? "text-signal-long"
                      : "text-signal-short"
                  )}
                >
                  {live.change24h != null
                    ? `${live.change24h >= 0 ? "+" : ""}${live.change24h.toFixed(2)}% 24h`
                    : live.source ?? "Quote tersedia"}
                </div>
              </>
            ) : (
              <>
                <div className="font-mono text-xs text-ink-400">
                  {formatTimeAgo(signal.createdAt)}
                </div>
                <div className="mt-1 font-mono text-sm text-ink-200">
                  Skor heuristik {signal.confidence}/100
                </div>
              </>
            )}
          </div>
        </div>

        {/* price levels */}
        <div className="mb-4 grid grid-cols-3 gap-3 rounded-lg bg-base-900/70 p-3">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-ink-400">
              Entry
            </div>
            <div className="mt-0.5 font-mono text-sm font-medium text-ink-100">
              {formatPrice(signal.entry)}
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-ink-400">
              SL
            </div>
            <div className="mt-0.5 font-mono text-sm font-medium text-signal-short">
              {formatPrice(signal.stopLoss)}
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-ink-400">
              TP1
            </div>
            <div className="mt-0.5 font-mono text-sm font-medium text-signal-long">
              {signal.takeProfit[0] != null
                ? formatPrice(signal.takeProfit[0])
                : "—"}
            </div>
          </div>
        </div>

        {pnlPercent != null && (
          <div className="mb-3 flex items-center justify-between text-xs">
            <span className="text-ink-400">vs entry ({signal.direction})</span>
            <span
              className={cn(
                "font-mono font-medium",
                pnlPercent >= 0 ? "text-signal-long" : "text-signal-short"
              )}
            >
              {pnlPercent >= 0 ? "+" : ""}
              {pnlPercent.toFixed(2)}%
            </span>
          </div>
        )}

        {/* summary */}
        <p className="mb-4 line-clamp-2 text-sm leading-relaxed text-ink-300">
          {displaySignalSummary(signal.summary)}
        </p>

        {/* factors */}
        <div className="flex flex-wrap gap-1.5">
          {topFactors.map((f) => (
            <FactorBadge key={f.key} factor={f} />
          ))}
          {signal.factors.length > 4 && (
            <span className="self-center font-mono text-[11px] text-ink-400">
              +{signal.factors.length - 4} faktor
            </span>
          )}
        </div>

        {/* footer meta */}
        <div className="mt-4 flex items-center justify-between border-t border-base-700/80 pt-3 text-xs text-ink-400">
          <span className="font-mono">{signal.timeframe}</span>
          <div className="flex items-center gap-3 font-mono">
            <span title="Skor deterministik internal; bukan probabilitas menang terukur">Skor {signal.confidence}/100</span>
            <span title="Rasio nominal sebelum biaya, spread, slippage, dan gap">R:R nominal {signal.riskReward.toFixed(1)}</span>
          </div>
        </div>
      </Link>
    </motion.article>
  );
}
