import assert from "node:assert/strict";
import test from "node:test";
import type { MarketAsset } from "./market-types";
import {
  createMarketUniverseSnapshot,
  MIN_SIGNAL_ASSET_VOLUME_USD,
  selectSignalAssets,
  SIGNAL_SELECTION_SIZE,
} from "./market-universe";

const NOW = new Date("2026-12-06T03:00:00.000Z");

function makeAssets(): MarketAsset[] {
  return Array.from({ length: 1_000 }, (_, index) => {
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
      totalVolume: 20_000_000,
      circulatingSupply: 10_000,
      totalSupply: 10_000,
      maxSupply: null,
      lastUpdated: new Date(NOW.getTime() - 60_000).toISOString(),
    };
  });
}

function snapshotWith(assets: MarketAsset[], fetchedAt = new Date(NOW.getTime() - 60_000).toISOString()) {
  return createMarketUniverseSnapshot(assets, fetchedAt);
}

test("selects exactly 15 eligible assets in deterministic market-cap rank order", () => {
  const assets = makeAssets();
  assets[0] = { ...assets[0], id: "tether", symbol: "USDT", name: "Tether" };
  assets[1] = { ...assets[1], totalVolume: MIN_SIGNAL_ASSET_VOLUME_USD - 1 };
  assets[2] = { ...assets[2], symbol: "COLLISION" };
  assets[3] = { ...assets[3], symbol: "COLLISION" };

  const result = selectSignalAssets(snapshotWith(assets), NOW);

  assert.equal(result.selected.length, SIGNAL_SELECTION_SIZE);
  assert.equal(result.selected[0].providerId, "asset-5");
  assert.deepEqual(result.selected.map((asset) => asset.marketCapRank), Array.from({ length: 15 }, (_, i) => i + 5));
  assert.ok(!result.selected.some((asset) => asset.symbol === "USDT" || asset.symbol === "COLLISION"));
  assert.ok(result.selected.every((asset) => asset.totalVolume! >= MIN_SIGNAL_ASSET_VOLUME_USD));
});

test("rejects duplicate provider IDs and duplicate market-cap ranks as an invalid universe", () => {
  const duplicateId = makeAssets();
  duplicateId[1] = { ...duplicateId[1], id: duplicateId[0].id };
  const byId = selectSignalAssets(snapshotWith(duplicateId), NOW);
  assert.deepEqual(byId.selected, []);
  assert.match(byId.blockedReasons.join(" "), /duplikat/i);

  const duplicateRank = makeAssets();
  duplicateRank[1] = { ...duplicateRank[1], marketCapRank: duplicateRank[0].marketCapRank };
  const byRank = selectSignalAssets(snapshotWith(duplicateRank), NOW);
  assert.deepEqual(byRank.selected, []);
  assert.match(byRank.blockedReasons.join(" "), /Rank market cap duplikat/);
});

test("excludes known stablecoins and every asset with an ambiguous symbol", () => {
  const assets = makeAssets();
  assets[0] = { ...assets[0], id: "usd-coin", symbol: "USDC", name: "USDC" };
  assets[1] = { ...assets[1], symbol: "DUP" };
  assets[2] = { ...assets[2], symbol: "DUP" };

  const result = selectSignalAssets(snapshotWith(assets), NOW);
  assert.ok(!result.selected.some((asset) => asset.providerId === "usd-coin"));
  assert.ok(!result.selected.some((asset) => asset.symbol === "DUP"));
});

test("requires 24-hour quote volume at or above the explicit USD threshold", () => {
  const assets = makeAssets();
  for (let index = 0; index < 20; index += 1) {
    assets[index] = { ...assets[index], totalVolume: MIN_SIGNAL_ASSET_VOLUME_USD - 1 };
  }
  const result = selectSignalAssets(snapshotWith(assets), NOW);
  assert.equal(result.selected.length, SIGNAL_SELECTION_SIZE);
  assert.equal(result.selected[0].marketCapRank, 21);
});

test("rejects incomplete top-1,000 snapshots and rank gaps", () => {
  const shortSnapshot = snapshotWith(makeAssets().slice(0, 999));
  const shortResult = selectSignalAssets(shortSnapshot, NOW);
  assert.deepEqual(shortResult.selected, []);
  assert.match(shortResult.blockedReasons.join(" "), /tepat 1.000 aset/);

  const assets = makeAssets();
  assets[999] = { ...assets[999], marketCapRank: null };
  const missingRank = selectSignalAssets(snapshotWith(assets), NOW);
  assert.deepEqual(missingRank.selected, []);
  assert.match(missingRank.blockedReasons.join(" "), /Rank market cap tidak valid/);
});

test("abstains on stale universe snapshots or stale selected-asset quotes", () => {
  const staleSnapshot = snapshotWith(makeAssets(), new Date(NOW.getTime() - 16 * 60_000).toISOString());
  const staleResult = selectSignalAssets(staleSnapshot, NOW);
  assert.deepEqual(staleResult.selected, []);
  assert.match(staleResult.blockedReasons.join(" "), /stale/i);

  const assets = makeAssets();
  for (let index = 0; index < 30; index += 1) {
    assets[index] = { ...assets[index], lastUpdated: new Date(NOW.getTime() - 16 * 60_000).toISOString() };
  }
  const quoteResult = selectSignalAssets(snapshotWith(assets), NOW);
  assert.equal(quoteResult.selected.length, SIGNAL_SELECTION_SIZE);
  assert.equal(quoteResult.selected[0].marketCapRank, 31);
});

test("abstains instead of returning a partial watchlist when fewer than 15 qualify", () => {
  const assets = makeAssets();
  for (let index = 0; index < 990; index += 1) {
    assets[index] = { ...assets[index], totalVolume: MIN_SIGNAL_ASSET_VOLUME_USD - 1 };
  }
  const result = selectSignalAssets(snapshotWith(assets), NOW);
  assert.deepEqual(result.selected, []);
  assert.match(result.blockedReasons.join(" "), /Hanya 10\/15/);
});

test("abstains if the snapshot content no longer matches its versioned hash", () => {
  const snapshot = snapshotWith(makeAssets());
  snapshot.assets[0] = { ...snapshot.assets[0], totalVolume: 1 };
  const result = selectSignalAssets(snapshot, NOW);
  assert.deepEqual(result.selected, []);
  assert.match(result.blockedReasons.join(" "), /Hash snapshot/);
});
