import { getSignalsRepository, type SignalsRepositorySource } from "./signals-repository";
import {
  fetchCoinGeckoMarketUniverse,
  selectSignalAssets,
  type MarketUniverseSnapshot,
  type SelectedMarketAsset,
} from "./market-universe";

const PUBLICATION_BLOCKED_REASON =
  "Publikasi dinonaktifkan: faktor wajib, gate entry berbasis candle, freshness, hak redistribusi, dan validasi out-of-sample belum tervalidasi.";

type SelectedAssetSummary = Pick<
  SelectedMarketAsset,
  "providerId" | "symbol" | "name" | "marketCapRank" | "currentPrice" | "totalVolume" | "lastUpdated"
>;

export interface PipelineResult {
  /** Sinyal sengaja kosong sampai gate entry baru teruji; bukan kandidat entry. */
  candidates: never[];
  universeSnapshot: Pick<
    MarketUniverseSnapshot,
    "universeVersion" | "snapshotId" | "source" | "currency" | "fetchedAt" | "requestedCount" | "pagesFetched" | "complete"
  > | null;
  selectedAssets: SelectedAssetSummary[];
  published: string[];
  skipped: string[];
  dryRun: true;
  errors: string[];
  source: SignalsRepositorySource;
  publicationEnabled: false;
}

export async function runSemiAutoPipeline(options?: {
  publish?: boolean;
  snapshot?: MarketUniverseSnapshot;
  now?: Date;
  loadSnapshot?: () => Promise<MarketUniverseSnapshot>;
}): Promise<PipelineResult> {
  const repository = getSignalsRepository();

  // This guard intentionally runs before market reads or any repository operation.
  if (options?.publish === true) {
    return {
      candidates: [],
      universeSnapshot: null,
      selectedAssets: [],
      published: [],
      skipped: [PUBLICATION_BLOCKED_REASON],
      dryRun: true,
      errors: [PUBLICATION_BLOCKED_REASON],
      source: repository.source,
      publicationEnabled: false,
    };
  }

  try {
    const snapshot = options?.snapshot ?? await (options?.loadSnapshot ?? fetchCoinGeckoMarketUniverse)();
    const selection = selectSignalAssets(snapshot, options?.now ?? new Date());
    const selectedAssets = selection.selected.map((asset) => ({
      providerId: asset.providerId,
      symbol: asset.symbol,
      name: asset.name,
      marketCapRank: asset.marketCapRank,
      currentPrice: asset.currentPrice,
      totalVolume: asset.totalVolume,
      lastUpdated: asset.lastUpdated,
    }));
    const errors = selectedAssets.length === 15
      ? []
      : selection.blockedReasons;

    return {
      candidates: [],
      universeSnapshot: {
        universeVersion: snapshot.universeVersion,
        snapshotId: snapshot.snapshotId,
        source: snapshot.source,
        currency: snapshot.currency,
        fetchedAt: snapshot.fetchedAt,
        requestedCount: snapshot.requestedCount,
        pagesFetched: snapshot.pagesFetched,
        complete: snapshot.complete,
      },
      selectedAssets,
      published: [],
      skipped: selection.blockedReasons,
      dryRun: true,
      errors,
      source: repository.source,
      publicationEnabled: false,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Market universe gagal dimuat";
    return {
      candidates: [],
      universeSnapshot: null,
      selectedAssets: [],
      published: [],
      skipped: [message],
      dryRun: true,
      errors: [message],
      source: repository.source,
      publicationEnabled: false,
    };
  }
}

export { PUBLICATION_BLOCKED_REASON };
