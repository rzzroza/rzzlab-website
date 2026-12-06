import assert from "node:assert/strict";
import test from "node:test";
import type { MarketAsset } from "./market-types";
import { createMarketUniverseSnapshot, MIN_SIGNAL_ASSET_VOLUME_USD } from "./market-universe";
import { runSemiAutoPipeline } from "./pipeline";

const NOW = new Date("2026-12-06T03:00:00.000Z");

function validSnapshot() {
  const assets: MarketAsset[] = Array.from({ length: 1_000 }, (_, index) => {
    const rank = index + 1;
    return {
      id: `asset-${rank}`,
      symbol: `A${rank}`,
      name: `Asset ${rank}`,
      marketCapRank: rank,
      currentPrice: rank,
      priceChange24h: 0,
      priceChange7d: 0,
      marketCap: 100_000_000,
      totalVolume: MIN_SIGNAL_ASSET_VOLUME_USD,
      circulatingSupply: 10_000,
      totalSupply: 10_000,
      maxSupply: null,
      lastUpdated: new Date(NOW.getTime() - 60_000).toISOString(),
    };
  });
  return createMarketUniverseSnapshot(assets, new Date(NOW.getTime() - 60_000).toISOString());
}

test("blocks legacy publication before loading market data or touching a repository", async () => {
  let loadCalls = 0;
  const result = await runSemiAutoPipeline({
    publish: true,
    loadSnapshot: async () => {
      loadCalls += 1;
      throw new Error("must not be called");
    },
  });

  assert.deepEqual(result.candidates, []);
  assert.deepEqual(result.selectedAssets, []);
  assert.deepEqual(result.published, []);
  assert.equal(result.universeSnapshot, null);
  assert.equal(result.dryRun, true);
  assert.equal(result.publicationEnabled, false);
  assert.equal(loadCalls, 0);
  assert.match(result.errors.join("\n"), /Publikasi dinonaktifkan/);
});

test("dry-run selects a provider-ID watchlist but never emits candidates or signals", async () => {
  const result = await runSemiAutoPipeline({ snapshot: validSnapshot(), now: NOW });

  assert.equal(result.selectedAssets.length, 15);
  assert.equal(result.selectedAssets[0].providerId, "asset-1");
  assert.equal(result.universeSnapshot?.universeVersion, "coingecko-top-1000-v1");
  assert.equal(result.universeSnapshot?.complete, true);
  assert.equal(typeof result.universeSnapshot?.snapshotId, "string");
  assert.deepEqual(result.candidates, []);
  assert.deepEqual(result.published, []);
  assert.equal(result.publicationEnabled, false);
  assert.equal(result.dryRun, true);
  assert.equal(result.errors.length, 0);
});

test("does not produce a partial watchlist when fewer than 15 assets qualify", async () => {
  const snapshot = validSnapshot();
  snapshot.assets = snapshot.assets.map((asset, index) =>
    index < 990 ? { ...asset, totalVolume: MIN_SIGNAL_ASSET_VOLUME_USD - 1 } : asset
  );
  // Rebuild the digest after intentionally creating a valid but low-liquidity snapshot.
  const fresh = createMarketUniverseSnapshot(snapshot.assets, snapshot.fetchedAt);
  const result = await runSemiAutoPipeline({ snapshot: fresh, now: NOW });

  assert.deepEqual(result.selectedAssets, []);
  assert.deepEqual(result.candidates, []);
  assert.ok(result.errors.length > 0);
  assert.match(result.errors.join(" "), /Hanya 10\/15/);
});

test("returns a fail-closed error for a missing, malformed, or unavailable universe", async () => {
  const result = await runSemiAutoPipeline({
    loadSnapshot: async () => {
      throw new Error("CoinGecko markets page 2 failed (429)");
    },
  });

  assert.deepEqual(result.selectedAssets, []);
  assert.deepEqual(result.candidates, []);
  assert.deepEqual(result.published, []);
  assert.equal(result.universeSnapshot, null);
  assert.equal(result.publicationEnabled, false);
  assert.match(result.errors.join(" "), /429/);
});
