import { createHash } from "node:crypto";
import { buildCoinGeckoMarketsUrl, MARKET_ASSET_LIMIT, MARKET_PAGE_NUMBERS, MARKET_PAGE_SIZE } from "./market-config";
import type { MarketAsset } from "./market-types";

export const SIGNAL_UNIVERSE_VERSION = "coingecko-top-1000-v1";
export const SIGNAL_SELECTION_SIZE = 15;
export const MIN_SIGNAL_ASSET_VOLUME_USD = 10_000_000;
export const MAX_UNIVERSE_AGE_MS = 15 * 60_000;
export const MAX_ASSET_QUOTE_AGE_MS = 15 * 60_000;

export interface MarketUniverseSnapshot {
  universeVersion: typeof SIGNAL_UNIVERSE_VERSION;
  snapshotId: string;
  source: "CoinGecko";
  currency: "USD";
  fetchedAt: string;
  requestedCount: 1_000;
  pagesFetched: number;
  complete: boolean;
  assets: MarketAsset[];
}

export interface SelectedMarketAsset extends MarketAsset {
  providerId: string;
}

export interface SignalAssetSelection {
  selected: SelectedMarketAsset[];
  eligibleCount: number;
  blockedReasons: string[];
}

const STABLECOIN_IDS = new Set([
  "tether",
  "usd-coin",
  "dai",
  "binance-usd",
  "first-digital-usd",
  "true-usd",
  "paxos-standard",
  "paypal-usd",
  "ethena-usde",
  "usde",
  "usds",
  "usdd",
  "frax",
  "liquity-usd",
  "crvusd",
  "gusd",
  "reserve-rights-token",
  "usdx",
  "usd0",
  "usual-usd",
  "usdtb",
  "usyc",
]);

const STABLECOIN_SYMBOLS = new Set([
  "USDT", "USDC", "DAI", "BUSD", "FDUSD", "TUSD", "USDE", "USDS",
  "USDD", "USDP", "FRAX", "LUSD", "CRVUSD", "GUSD", "USD0", "USDX",
  "USDTB", "USYC", "PYUSD", "UST", "USTC", "EURC", "EURS", "EURT",
  "USDB", "USRS", "USX", "USUALUSD",
]);

function finiteNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function nonNegativeNumber(value: unknown): number | null {
  const number = finiteNumber(value);
  return number !== null && number >= 0 ? number : null;
}

function validIsoDate(value: unknown): string | null {
  if (typeof value !== "string" || !Number.isFinite(Date.parse(value))) return null;
  return new Date(value).toISOString();
}

export function parseCoinGeckoMarketAsset(value: unknown): MarketAsset | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const row = value as Record<string, unknown>;
  const id = typeof row.id === "string" ? row.id.trim() : "";
  const symbol = typeof row.symbol === "string" ? row.symbol.trim().toUpperCase() : "";
  const name = typeof row.name === "string" ? row.name.trim() : "";
  const currentPrice = nonNegativeNumber(row.current_price);
  if (!id || !symbol || !name || currentPrice === null || currentPrice <= 0) return null;

  const rank = finiteNumber(row.market_cap_rank);
  return {
    id,
    symbol,
    name,
    marketCapRank: rank !== null && Number.isInteger(rank) && rank > 0 ? rank : null,
    currentPrice,
    priceChange24h: finiteNumber(row.price_change_percentage_24h),
    priceChange7d: finiteNumber(row.price_change_percentage_7d_in_currency),
    marketCap: nonNegativeNumber(row.market_cap),
    totalVolume: nonNegativeNumber(row.total_volume),
    circulatingSupply: nonNegativeNumber(row.circulating_supply),
    totalSupply: nonNegativeNumber(row.total_supply),
    maxSupply: nonNegativeNumber(row.max_supply),
    lastUpdated: validIsoDate(row.last_updated),
  };
}

function snapshotDigest(universeVersion: string, fetchedAt: string, assets: readonly MarketAsset[]): string {
  const canonical = JSON.stringify({ universeVersion, fetchedAt, assets });
  return createHash("sha256").update(canonical).digest("hex");
}

export function createMarketUniverseSnapshot(
  assets: MarketAsset[],
  fetchedAt = new Date().toISOString(),
  complete = true,
): MarketUniverseSnapshot {
  return {
    universeVersion: SIGNAL_UNIVERSE_VERSION,
    snapshotId: snapshotDigest(SIGNAL_UNIVERSE_VERSION, fetchedAt, assets),
    source: "CoinGecko",
    currency: "USD",
    fetchedAt,
    requestedCount: MARKET_ASSET_LIMIT,
    pagesFetched: MARKET_PAGE_NUMBERS.length,
    complete,
    assets,
  };
}

export async function fetchCoinGeckoMarketUniverse(
  now = new Date(),
  fetcher: typeof fetch = fetch,
): Promise<MarketUniverseSnapshot> {
  const useProApi = Boolean(process.env.COINGECKO_API_KEY?.trim());
  const headers: Record<string, string> = { Accept: "application/json" };
  const key = process.env.COINGECKO_API_KEY?.trim();
  if (key) headers["x-cg-pro-api-key"] = key;

  const pages = await Promise.all(MARKET_PAGE_NUMBERS.map(async (page) => {
    const response = await fetcher(buildCoinGeckoMarketsUrl(page, useProApi), {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`CoinGecko markets page ${page} failed (${response.status})`);
    const payload: unknown = await response.json();
    if (!Array.isArray(payload) || payload.length !== MARKET_PAGE_SIZE) {
      throw new Error(`CoinGecko markets page ${page} is incomplete`);
    }
    const parsed = payload.map(parseCoinGeckoMarketAsset);
    if (parsed.some((asset) => asset === null)) {
      throw new Error(`CoinGecko markets page ${page} contains invalid asset rows`);
    }
    return parsed as MarketAsset[];
  }));

  const assets = pages.flat();
  const snapshot = createMarketUniverseSnapshot(assets, now.toISOString(), true);
  const integrity = validateUniverseIntegrity(snapshot);
  if (integrity.length > 0) throw new Error(integrity.join("; "));
  return snapshot;
}

function validateUniverseIntegrity(snapshot: MarketUniverseSnapshot): string[] {
  const errors: string[] = [];
  if (snapshot.universeVersion !== SIGNAL_UNIVERSE_VERSION) errors.push("Versi universe tidak didukung");
  if (snapshot.source !== "CoinGecko" || snapshot.currency !== "USD") errors.push("Basis sumber/currency tidak valid");
  if (snapshot.complete !== true) errors.push("Snapshot universe tidak lengkap");
  if (snapshot.requestedCount !== MARKET_ASSET_LIMIT || snapshot.pagesFetched !== MARKET_PAGE_NUMBERS.length) {
    errors.push("Metadata jumlah/page snapshot tidak sesuai top-1.000");
  }
  if (!Array.isArray(snapshot.assets) || snapshot.assets.length !== MARKET_ASSET_LIMIT) {
    errors.push("Snapshot harus berisi tepat 1.000 aset");
    return errors;
  }

  const ids = new Set<string>();
  const ranks = new Set<number>();
  for (const asset of snapshot.assets) {
    if (!asset.id.trim() || ids.has(asset.id)) errors.push(`ID provider kosong/duplikat: ${asset.id || "(kosong)"}`);
    ids.add(asset.id);
    if (!Number.isInteger(asset.marketCapRank) || asset.marketCapRank! < 1 || asset.marketCapRank! > MARKET_ASSET_LIMIT) {
      errors.push(`Rank market cap tidak valid untuk ${asset.id}`);
    } else if (ranks.has(asset.marketCapRank!)) {
      errors.push(`Rank market cap duplikat: ${asset.marketCapRank}`);
    } else {
      ranks.add(asset.marketCapRank!);
    }
  }
  if (ids.size !== MARKET_ASSET_LIMIT) errors.push("ID provider tidak unik untuk seluruh universe");
  if (ranks.size !== MARKET_ASSET_LIMIT) errors.push("Rank 1–1.000 tidak lengkap");
  if (snapshot.snapshotId !== snapshotDigest(snapshot.universeVersion, snapshot.fetchedAt, snapshot.assets)) {
    errors.push("Hash snapshot tidak cocok dengan isi data");
  }
  return [...new Set(errors)];
}

function isKnownStablecoin(asset: MarketAsset): boolean {
  const id = asset.id.toLowerCase();
  const symbol = asset.symbol.toUpperCase();
  const name = asset.name.toLowerCase();
  return STABLECOIN_IDS.has(id) || STABLECOIN_SYMBOLS.has(symbol) ||
    /\b(stablecoin|stable coin|usd coin|us dollar|euro stablecoin)\b/.test(name);
}

function isFresh(timestamp: string | null, nowMs: number, maxAgeMs: number): boolean {
  if (!timestamp) return false;
  const age = nowMs - Date.parse(timestamp);
  return Number.isFinite(age) && age >= 0 && age <= maxAgeMs;
}

export function selectSignalAssets(
  snapshot: MarketUniverseSnapshot,
  now = new Date(),
): SignalAssetSelection {
  const integrityErrors = validateUniverseIntegrity(snapshot);
  const fetchedAt = Date.parse(snapshot.fetchedAt);
  const snapshotAge = now.getTime() - fetchedAt;
  if (!Number.isFinite(fetchedAt) || snapshotAge < 0 || snapshotAge > MAX_UNIVERSE_AGE_MS) {
    integrityErrors.push("Snapshot universe stale atau memiliki timestamp tidak valid");
  }
  if (integrityErrors.length > 0) {
    return { selected: [], eligibleCount: 0, blockedReasons: [...new Set(integrityErrors)] };
  }

  const symbolCounts = new Map<string, number>();
  for (const asset of snapshot.assets) {
    const symbol = asset.symbol.trim().toUpperCase();
    symbolCounts.set(symbol, (symbolCounts.get(symbol) ?? 0) + 1);
  }

  const eligible = snapshot.assets.filter((asset) =>
    !isKnownStablecoin(asset) &&
    (symbolCounts.get(asset.symbol.trim().toUpperCase()) ?? 0) === 1 &&
    asset.totalVolume !== null && asset.totalVolume >= MIN_SIGNAL_ASSET_VOLUME_USD &&
    isFresh(asset.lastUpdated, now.getTime(), MAX_ASSET_QUOTE_AGE_MS)
  ).sort((left, right) =>
    left.marketCapRank! - right.marketCapRank! || left.id.localeCompare(right.id)
  );

  const selected = (
    eligible.length >= SIGNAL_SELECTION_SIZE
      ? eligible.slice(0, SIGNAL_SELECTION_SIZE)
      : []
  ).map((asset) => ({
    ...asset,
    providerId: asset.id,
  }));
  const blockedReasons: string[] = [];
  if (eligible.length < SIGNAL_SELECTION_SIZE) {
    blockedReasons.push(`Hanya ${eligible.length}/${SIGNAL_SELECTION_SIZE} aset memenuhi filter identitas, freshness, non-stablecoin dan volume ≥ US$${MIN_SIGNAL_ASSET_VOLUME_USD.toLocaleString("en-US")}.`);
  }
  blockedReasons.push("Pengecualian stablecoin memakai katalog ID/simbol eksplisit; cakupannya belum menjadi klasifikasi lengkap terverifikasi.");

  return { selected, eligibleCount: eligible.length, blockedReasons };
}
