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
      <Header />
      <MarketDashboard
        activeSignals={activeSignals}
        signalFeedAvailable={signalFeedAvailable}
      />
    </>
  );
}
