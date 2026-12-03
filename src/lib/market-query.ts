import type { MarketAsset } from "./market-types";

export const MARKET_MOBILE_PAGE_SIZE = 10;
export const MARKET_DESKTOP_PAGE_SIZE = 25;
export const MARKET_SEARCH_MAX_LENGTH = 64;

export type MarketSortKey = "rank" | "marketCap" | "volume" | "change24h" | "change7d";
export type MarketSortDirection = "asc" | "desc";
export type MarketDirectionFilter = "all" | "gainers" | "decliners";

export interface MarketQuery {
  q: string;
  direction: MarketDirectionFilter;
  minimumVolume: number;
  sort: MarketSortKey;
  order: MarketSortDirection;
  page: number;
  pageSize: number;
}

export interface MarketPageResult {
  assets: MarketAsset[];
  filteredCount: number;
  page: number;
  pageCount: number;
  pageSize: number;
}

const SORT_KEYS = new Set<MarketSortKey>([
  "rank",
  "marketCap",
  "volume",
  "change24h",
  "change7d",
]);
const DIRECTIONS = new Set<MarketDirectionFilter>(["all", "gainers", "decliners"]);
const VOLUME_THRESHOLDS = new Set([0, 1_000_000, 10_000_000, 100_000_000]);
const PAGE_SIZES = new Set([MARKET_MOBILE_PAGE_SIZE, MARKET_DESKTOP_PAGE_SIZE]);

function positiveInteger(value: string | null, fallback: number): number {
  if (value === null || value.length > 12) return fallback;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export function parseMarketQuery(params: URLSearchParams): MarketQuery {
  const sortValue = params.get("sort") as MarketSortKey | null;
  const sort = sortValue && SORT_KEYS.has(sortValue) ? sortValue : "rank";
  const requestedOrder = params.get("order");
  const order: MarketSortDirection = requestedOrder === "asc" || requestedOrder === "desc"
    ? requestedOrder
    : sort === "rank" ? "asc" : "desc";
  const rawDirection = params.get("direction") as MarketDirectionFilter | null;
  const direction = rawDirection && DIRECTIONS.has(rawDirection) ? rawDirection : "all";
  const parsedVolume = Number(params.get("minVolume"));
  const minimumVolume = VOLUME_THRESHOLDS.has(parsedVolume) ? parsedVolume : 0;
  const parsedPageSize = Number(params.get("pageSize"));
  const pageSize = PAGE_SIZES.has(parsedPageSize) ? parsedPageSize : MARKET_DESKTOP_PAGE_SIZE;
  const rawQuery = params.get("q") ?? "";

  return {
    q: rawQuery.trim().slice(0, MARKET_SEARCH_MAX_LENGTH),
    direction,
    minimumVolume,
    sort,
    order,
    page: positiveInteger(params.get("page"), 1),
    pageSize,
  };
}

function getSortValue(asset: MarketAsset, sort: MarketSortKey): number | null {
  switch (sort) {
    case "rank": return asset.marketCapRank;
    case "marketCap": return asset.marketCap;
    case "volume": return asset.totalVolume;
    case "change24h": return asset.priceChange24h;
    case "change7d": return asset.priceChange7d;
  }
}

export function queryMarkets(assets: readonly MarketAsset[], query: MarketQuery): MarketPageResult {
  const normalizedQuery = query.q.toLocaleLowerCase("id-ID");
  const filtered = assets.filter((asset) => {
    if (
      normalizedQuery &&
      !asset.name.toLocaleLowerCase("id-ID").includes(normalizedQuery) &&
      !asset.symbol.toLocaleLowerCase("id-ID").includes(normalizedQuery)
    ) return false;
    if (query.direction === "gainers" && !(asset.priceChange24h !== null && asset.priceChange24h > 0)) return false;
    if (query.direction === "decliners" && !(asset.priceChange24h !== null && asset.priceChange24h < 0)) return false;
    if (query.minimumVolume > 0 && !(asset.totalVolume !== null && asset.totalVolume >= query.minimumVolume)) return false;
    return true;
  });

  filtered.sort((left, right) => {
    const leftValue = getSortValue(left, query.sort);
    const rightValue = getSortValue(right, query.sort);
    if (leftValue === null && rightValue !== null) return 1;
    if (leftValue !== null && rightValue === null) return -1;
    if (leftValue !== null && rightValue !== null && leftValue !== rightValue) {
      return query.order === "asc" ? leftValue - rightValue : rightValue - leftValue;
    }

    const leftRank = left.marketCapRank ?? Number.MAX_SAFE_INTEGER;
    const rightRank = right.marketCapRank ?? Number.MAX_SAFE_INTEGER;
    return leftRank - rightRank || left.id.localeCompare(right.id);
  });

  const filteredCount = filtered.length;
  const pageCount = Math.max(1, Math.ceil(filteredCount / query.pageSize));
  const page = Math.min(query.page, pageCount);
  const start = (page - 1) * query.pageSize;

  return {
    assets: filtered.slice(start, start + query.pageSize),
    filteredCount,
    page,
    pageCount,
    pageSize: query.pageSize,
  };
}

export function isMarketAsset(value: unknown): value is MarketAsset {
  if (!value || typeof value !== "object") return false;
  const asset = value as Record<string, unknown>;
  const nullableNumber = (candidate: unknown) => candidate === null || (typeof candidate === "number" && Number.isFinite(candidate));
  const nullableNonNegativeNumber = (candidate: unknown) => candidate === null || (typeof candidate === "number" && Number.isFinite(candidate) && candidate >= 0);
  const nullableString = (candidate: unknown) => candidate === null || typeof candidate === "string";

  return typeof asset.id === "string" && asset.id.length > 0 &&
    typeof asset.symbol === "string" && asset.symbol.length > 0 &&
    typeof asset.name === "string" && asset.name.length > 0 &&
    (asset.marketCapRank === null || (typeof asset.marketCapRank === "number" && Number.isInteger(asset.marketCapRank) && asset.marketCapRank > 0)) &&
    typeof asset.currentPrice === "number" && Number.isFinite(asset.currentPrice) && asset.currentPrice > 0 &&
    nullableNumber(asset.priceChange24h) && nullableNumber(asset.priceChange7d) &&
    nullableNonNegativeNumber(asset.marketCap) && nullableNonNegativeNumber(asset.totalVolume) &&
    nullableNonNegativeNumber(asset.circulatingSupply) && nullableNonNegativeNumber(asset.totalSupply) &&
    nullableNonNegativeNumber(asset.maxSupply) && nullableString(asset.lastUpdated);
}

export function isMarketsPayload(value: unknown): value is import("./market-types").MarketsPayload {
  if (!value || typeof value !== "object") return false;
  const payload = value as Record<string, unknown>;
  const stats = payload.stats;
  if (!stats || typeof stats !== "object") return false;
  const summary = stats as Record<string, unknown>;
  const pageSize = typeof payload.pageSize === "number" ? payload.pageSize : 0;
  const filteredCount = typeof payload.filteredCount === "number" ? payload.filteredCount : -1;
  const page = typeof payload.page === "number" ? payload.page : 0;
  const pageCount = typeof payload.pageCount === "number" ? payload.pageCount : 0;
  if (!Array.isArray(payload.assets) || !payload.assets.every(isMarketAsset)) return false;
  const assets = payload.assets as MarketAsset[];
  const expectedPageCount = Math.max(1, Math.ceil(filteredCount / pageSize));
  const expectedPageLength = Math.max(0, Math.min(pageSize, filteredCount - (page - 1) * pageSize));

  return payload.source === "CoinGecko" && payload.currency === "USD" &&
    typeof payload.fetchedAt === "string" && Number.isFinite(Date.parse(payload.fetchedAt)) &&
    typeof payload.requestedCount === "number" && Number.isInteger(payload.requestedCount) && payload.requestedCount > 0 &&
    typeof payload.pagesFetched === "number" && Number.isInteger(payload.pagesFetched) && payload.pagesFetched > 0 &&
    typeof payload.complete === "boolean" && typeof payload.staleFallback === "boolean" &&
    (payload.retryAfterSeconds === undefined || (typeof payload.retryAfterSeconds === "number" && Number.isInteger(payload.retryAfterSeconds) && payload.retryAfterSeconds > 0 && payload.retryAfterSeconds <= 900)) &&
    typeof payload.totalAssets === "number" && Number.isInteger(payload.totalAssets) && payload.totalAssets >= 0 &&
    typeof payload.filteredCount === "number" && Number.isInteger(payload.filteredCount) && payload.filteredCount >= 0 &&
    typeof payload.page === "number" && Number.isInteger(payload.page) && payload.page > 0 &&
    typeof payload.pageSize === "number" && Number.isInteger(payload.pageSize) && PAGE_SIZES.has(payload.pageSize) &&
    typeof payload.pageCount === "number" && Number.isInteger(payload.pageCount) && pageCount === expectedPageCount && page <= pageCount &&
    assets.length === expectedPageLength && new Set(assets.map((asset) => asset.id)).size === assets.length &&
    Array.isArray(payload.ambiguousSymbols) && payload.ambiguousSymbols.length <= 1_000 && payload.ambiguousSymbols.every((item) => typeof item === "string") &&
    typeof summary.advancing === "number" && Number.isFinite(summary.advancing) && summary.advancing >= 0 &&
    typeof summary.declining === "number" && Number.isFinite(summary.declining) && summary.declining >= 0 &&
    Number(summary.advancing) + Number(summary.declining) <= Number(payload.totalAssets) &&
    typeof summary.coveredMarketCap === "number" && Number.isFinite(summary.coveredMarketCap) && summary.coveredMarketCap >= 0;
}
