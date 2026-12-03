import type { SignalSource } from "@/lib/signals";

const SIGNAL_STALE_AFTER_MS = 30 * 60 * 1000;

export function DataStatusBanner({
  source,
  updatedAt,
}: {
  source: SignalSource;
  updatedAt?: string;
}) {
  if (source === "github-raw" || source === "github-api" || source === "file") {
    const timestamp = updatedAt ? Date.parse(updatedAt) : Number.NaN;
    if (!Number.isFinite(timestamp) || Date.now() - timestamp > SIGNAL_STALE_AFTER_MS) {
      return (
        <div role="status" className="mb-6 rounded-lg border border-yellow-500/30 bg-yellow-500/5 px-4 py-2.5 text-xs text-yellow-200">
          Snapshot sinyal terakhir tersimpan lebih dari 30 menit lalu atau waktunya tidak tersedia. Sistem belum menyediakan heartbeat pemeriksaan status terpisah, jadi kesegaran status dan hasil tidak dapat dipastikan dari timestamp ini saja.
        </div>
      );
    }
    return null;
  }

  if (source === "mock") {
    return (
      <div className="mb-6 rounded-lg border border-yellow-500/30 bg-yellow-500/5 px-4 py-2.5 text-xs text-yellow-200">
        Mode contoh (mock) aktif. Data ini bukan sinyal produksi dan hanya untuk
        pratinjau lokal.
      </div>
    );
  }

  return (
    <div className="mb-6 rounded-lg border border-signal-short/40 bg-signal-short/5 px-4 py-2.5 text-xs text-signal-short">
      Data sinyal sedang tidak tersedia. Situs tidak menampilkan data contoh
      sebagai pengganti. Coba beberapa saat lagi.
    </div>
  );
}

export function dataSourceLabel(source: SignalSource): string {
  switch (source) {
    case "github-raw":
    case "github-api":
      return "GitHub data repo";
    case "file":
      return "file lokal";
    case "mock":
      return "mock";
    default:
      return "tidak tersedia";
  }
}
