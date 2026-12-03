import Link from "next/link";
import { DataStatusBanner, dataSourceLabel } from "@/components/DataStatusBanner";
import { Header } from "@/components/Header";
import { CLOSED_STATUSES, getSignalsSnapshot } from "@/lib/signals";
import { cn, formatPrice, formatTimeAgo } from "@/lib/utils";
import type { Signal } from "@/lib/types";

export const dynamic = "force-dynamic";

function statusLabel(status: Signal["status"]) {
  switch (status) {
    case "hit_tp":
      return { text: "HIT TP", className: "bg-signal-long/20 text-signal-long" };
    case "hit_sl":
      return { text: "HIT SL", className: "bg-signal-short/20 text-signal-short" };
    case "expired":
      return { text: "EXPIRED", className: "bg-base-700 text-ink-300" };
    default:
      return { text: status, className: "bg-base-700 text-ink-300" };
  }
}

export default async function HistoryPage({
  searchParams,
}: {
  searchParams?: Promise<{ status?: string }>;
}) {
  const { status: statusFilter = "all" } = (await searchParams) ?? {};
  const snapshot = await getSignalsSnapshot();
  const closed = snapshot.signals.filter((signal) =>
    CLOSED_STATUSES.includes(signal.status)
  );

  const filtered =
    statusFilter === "hit_tp"
      ? closed.filter((s) => s.status === "hit_tp")
      : statusFilter === "hit_sl"
        ? closed.filter((s) => s.status === "hit_sl")
        : statusFilter === "expired"
          ? closed.filter((s) => s.status === "expired")
          : closed;

  const hitTp = closed.filter((s) => s.status === "hit_tp").length;
  const hitSl = closed.filter((s) => s.status === "hit_sl").length;
  const expired = closed.filter((s) => s.status === "expired").length;
  const resolved = hitTp + hitSl;
  const tpSharePct =
    resolved > 0 ? Math.round((hitTp / resolved) * 100) : null;

  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="mb-8 max-w-2xl">
          <h1 className="text-2xl font-semibold tracking-tight text-ink-100 sm:text-3xl">
            Riwayat sinyal
          </h1>
          <p className="mt-2 text-ink-300">
            Sinyal yang sudah tertutup: hit take-profit, hit stop-loss, atau
            expired. Status diperbarui dari pemeriksaan harga spot berkala, bukan rekonstruksi candle; jika TP dan SL tersentuh di antara pemeriksaan, urutan intrabar tidak diketahui.
          </p>
        </section>

        <DataStatusBanner source={snapshot.source} updatedAt={snapshot.updatedAt} />

        {/* Stats */}
        <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-base-700 bg-base-800/50 p-4">
            <div className="font-mono text-[11px] uppercase tracking-wider text-ink-400">
              Hit TP
            </div>
            <div className="mt-1 font-mono text-2xl font-semibold text-signal-long">
              {hitTp}
            </div>
          </div>
          <div className="rounded-lg border border-base-700 bg-base-800/50 p-4">
            <div className="font-mono text-[11px] uppercase tracking-wider text-ink-400">
              Hit SL
            </div>
            <div className="mt-1 font-mono text-2xl font-semibold text-signal-short">
              {hitSl}
            </div>
          </div>
          <div className="rounded-lg border border-base-700 bg-base-800/50 p-4">
            <div className="font-mono text-[11px] uppercase tracking-wider text-ink-400">
              Expired
            </div>
            <div className="mt-1 font-mono text-2xl font-semibold text-ink-200">
              {expired}
            </div>
          </div>
          <div className="rounded-lg border border-base-700 bg-base-800/50 p-4">
            <div className="font-mono text-[11px] uppercase tracking-wider text-ink-400">
              TP share
            </div>
            <div className="mt-1 font-mono text-2xl font-semibold text-ink-100">
              {tpSharePct != null ? `${tpSharePct}%` : "—"}
            </div>
            <div className="mt-0.5 font-mono text-[10px] text-ink-500">
              Hit TP / (Hit TP + Hit SL)
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="mb-6 flex flex-wrap items-center gap-2 text-sm">
          {(
            [
              ["all", "All"],
              ["hit_tp", "Hit TP"],
              ["hit_sl", "Hit SL"],
              ["expired", "Expired"],
            ] as const
          ).map(([key, label]) => (
            <Link
              key={key}
              href={key === "all" ? "/history" : `/history?status=${key}`}
              className={cn(
                "rounded-full px-3 py-1 font-medium transition-colors",
                statusFilter === key
                  ? "bg-base-700 text-ink-100"
                  : "text-ink-400 hover:bg-base-800 hover:text-ink-200"
              )}
            >
              {label}
            </Link>
          ))}
          <span className="ml-auto font-mono text-xs text-ink-400">
            {filtered.length} sinyal
            {snapshot.source === "mock" && (
              <span className="ml-2 rounded bg-base-700 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-ink-300">
                mock
              </span>
            )}
          </span>
        </div>

        <div className="overflow-hidden rounded-xl border border-base-700">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-base-700 bg-base-800/80 font-mono text-[11px] uppercase tracking-wider text-ink-400">
              <tr>
                <th className="px-4 py-3 font-medium">Pair</th>
                <th className="hidden px-4 py-3 font-medium sm:table-cell">
                  Direction
                </th>
                <th className="px-4 py-3 font-medium">Entry</th>
                <th className="hidden px-4 py-3 font-medium md:table-cell">
                  SL / TP1
                </th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="hidden px-4 py-3 font-medium lg:table-cell">
                  When
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-base-700/80">
              {filtered.map((s) => {
                const st = statusLabel(s.status);
                const isLong = s.direction === "LONG";
                return (
                  <tr
                    key={s.id}
                    className="bg-base-900/40 transition-colors hover:bg-base-800/60"
                  >
                    <td className="px-4 py-3">
                      <Link
                        href={`/signals/${s.id}`}
                        className="font-semibold text-ink-100 hover:underline"
                      >
                        {s.symbol}
                      </Link>
                      <div className="text-xs text-ink-400">{s.name}</div>
                    </td>
                    <td className="hidden px-4 py-3 sm:table-cell">
                      <span
                        className={cn(
                          "rounded px-1.5 py-0.5 font-mono text-[11px] font-medium uppercase",
                          isLong
                            ? "bg-signal-long/15 text-signal-long"
                            : "bg-signal-short/15 text-signal-short"
                        )}
                      >
                        {s.direction}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-ink-200">
                      {formatPrice(s.entry)}
                    </td>
                    <td className="hidden px-4 py-3 font-mono text-xs text-ink-400 md:table-cell">
                      <span className="text-signal-short">
                        {formatPrice(s.stopLoss)}
                      </span>
                      {" / "}
                      <span className="text-signal-long">
                        {formatPrice(s.takeProfit[0] ?? 0)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold",
                          st.className
                        )}
                      >
                        {st.text}
                      </span>
                    </td>
                    <td className="hidden px-4 py-3 font-mono text-xs text-ink-400 lg:table-cell">
                      {formatTimeAgo(s.createdAt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {filtered.length === 0 && (
            <p className="py-16 text-center text-ink-400">
              {snapshot.source === "unavailable"
                ? "Data sinyal tidak tersedia. Coba beberapa saat lagi."
                : `Belum ada sinyal tertutup${
                    statusFilter !== "all" ? " dengan status ini" : ""
                  }. Job status updater akan mengisi riwayat saat TP/SL tertembus.`}
            </p>
          )}
        </div>

        <p className="mt-6 text-center font-mono text-xs text-ink-500">
          TP share = hit_tp / (hit_tp + hit_sl); expired tidak dihitung. Ini rasio status, bukan probabilitas terkalibrasi; biaya, spread, dan urutan candle tidak diperhitungkan.
          {" "}Sumber: {dataSourceLabel(snapshot.source)}.
        </p>
      </main>
    </>
  );
}
