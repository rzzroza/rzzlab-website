import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { MarketDashboard } from "@/components/MarketDashboard";
import { getSignalsSnapshot } from "@/lib/signals";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Markets | rzzLAB",
  description:
    "Pantau harga, perubahan 24 jam dan 7 hari, kapitalisasi pasar, volume, serta suplai hingga 250 aset crypto.",
};

export default async function MarketsPage() {
  const snapshot = await getSignalsSnapshot();
  const activeSignals = snapshot.signals
    .filter((signal) => signal.status === "active")
    .map(({ id, symbol, direction }) => ({
      id,
      symbol: symbol.toUpperCase(),
      direction,
    }));
  const signalFeedAvailable = snapshot.source !== "unavailable";

  return (
    <>
      <a
        href="#market-main"
        className="sr-only z-[100] rounded bg-base-800 p-3 text-ink-100 focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:outline focus:outline-2 focus:outline-signal-long"
      >
        Lewati ke konten utama
      </a>
      <Header />
      <MarketDashboard
        activeSignals={activeSignals}
        signalFeedAvailable={signalFeedAvailable}
      />
    </>
  );
}
