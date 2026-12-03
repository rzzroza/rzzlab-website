import assert from "node:assert/strict";
import test from "node:test";
import {
  isMarketAsset,
  isMarketsPayload,
  MARKET_DESKTOP_PAGE_SIZE,
  MARKET_MOBILE_PAGE_SIZE,
  MARKET_SEARCH_MAX_LENGTH,
  parseMarketQuery,
  queryMarkets,
  type MarketQuery,
} from "./market-query";
import type { MarketAsset, MarketsPayload } from "./market-types";

function asset(index: number, overrides: Partial<MarketAsset> = {}): MarketAsset {
  return {
    id: `asset-${index}`,
    symbol: `T${index}`,
    name: `Token ${index}`,
    marketCapRank: index + 1,
    currentPrice: 1 + index,
    priceChange24h: index % 2 === 0 ? 2 : -2,
    priceChange7d: index,
    marketCap: 1_000 - index,
    totalVolume: 2_000_000,
    circulatingSupply: 10,
    totalSupply: 20,
    maxSupply: null,
    lastUpdated: "2026-12-04T00:00:00.000Z",
    ...overrides,
  };
}

const defaultQuery: MarketQuery = {
  q: "",
  direction: "all",
  minimumVolume: 0,
  sort: "rank",
  order: "asc",
  page: 1,
  pageSize: MARKET_DESKTOP_PAGE_SIZE,
};

test("parses valid mobile page and supported query values", () => {
  const query = parseMarketQuery(new URLSearchParams("q=bitcoin&direction=gainers&minVolume=10000000&sort=volume&order=desc&page=2&pageSize=10"));
  assert.deepEqual(query, {
    q: "bitcoin",
    direction: "gainers",
    minimumVolume: 10_000_000,
    sort: "volume",
    order: "desc",
    page: 2,
    pageSize: MARKET_MOBILE_PAGE_SIZE,
  });
});

test("bounds search length and rejects unsupported filters, sorting, page size, and page values", () => {
  const query = parseMarketQuery(new URLSearchParams(`q=${"x".repeat(100)}&direction=unknown&minVolume=999&sort=__proto__&order=sideways&page=-99&pageSize=100000`));
  assert.equal(query.q.length, MARKET_SEARCH_MAX_LENGTH);
  assert.equal(query.direction, "all");
  assert.equal(query.minimumVolume, 0);
  assert.equal(query.sort, "rank");
  assert.equal(query.order, "asc");
  assert.equal(query.page, 1);
  assert.equal(query.pageSize, MARKET_DESKTOP_PAGE_SIZE);
});

test("trims search and safely falls back for oversized page parameter", () => {
  const query = parseMarketQuery(new URLSearchParams("q=%20BTC%20&page=9999999999999"));
  assert.equal(query.q, "BTC");
  assert.equal(query.page, 1);
});

test("filters before pagination and clamps a requested page after the filtered count changes", () => {
  const assets = Array.from({ length: 31 }, (_, index) => asset(index));
  const result = queryMarkets(assets, {
    ...defaultQuery,
    direction: "gainers",
    page: 4,
    pageSize: 10,
  });
  assert.equal(result.filteredCount, 16);
  assert.equal(result.pageCount, 2);
  assert.equal(result.page, 2);
  assert.equal(result.assets.length, 6);
  assert.ok(result.assets.every((item) => (item.priceChange24h ?? 0) > 0));
});

test("searches both ticker and name and enforces minimum volume", () => {
  const assets = [
    asset(0, { name: "Bitcoin" }),
    asset(1, { symbol: "BTC", name: "Wrapped asset", totalVolume: 9_000_000 }),
    asset(2, { symbol: "ETH", name: "Ethereum", totalVolume: null }),
  ];
  const byName = queryMarkets(assets, { ...defaultQuery, q: "bitcoin", minimumVolume: 1_000_000 });
  const byTicker = queryMarkets(assets, { ...defaultQuery, q: "btc", minimumVolume: 1_000_000 });
  const overVolume = queryMarkets(assets, { ...defaultQuery, minimumVolume: 10_000_000 });
  assert.deepEqual(byName.assets.map((item) => item.id), ["asset-0"]);
  assert.deepEqual(byTicker.assets.map((item) => item.id), ["asset-1"]);
  assert.equal(overVolume.filteredCount, 0);
  assert.equal(overVolume.pageCount, 1);
});

test("sorting is stable and places missing metric values last", () => {
  const assets = [
    asset(1, { marketCap: null }),
    asset(3, { marketCap: 50 }),
    asset(2, { marketCap: 50 }),
  ];
  const result = queryMarkets(assets, { ...defaultQuery, sort: "marketCap", order: "desc" });
  assert.deepEqual(result.assets.map((item) => item.id), ["asset-2", "asset-3", "asset-1"]);
});

test("validates page data and rejects malformed or oversized cache records", () => {
  const row = asset(0);
  assert.equal(isMarketAsset(row), true);
  assert.equal(isMarketAsset({ ...row, currentPrice: Number.NaN }), false);

  const payload: MarketsPayload = {
    source: "CoinGecko",
    currency: "USD",
    fetchedAt: "2026-12-04T00:00:00.000Z",
    requestedCount: 1_000,
    pagesFetched: 4,
    complete: true,
    totalAssets: 1_000,
    filteredCount: 1,
    page: 1,
    pageSize: MARKET_MOBILE_PAGE_SIZE,
    pageCount: 1,
    staleFallback: false,
    ambiguousSymbols: [],
    stats: { advancing: 1, declining: 0, coveredMarketCap: 10 },
    assets: [row],
  };
  assert.equal(isMarketsPayload(payload), true);
  assert.equal(isMarketsPayload({ ...payload, assets: Array.from({ length: 26 }, (_, index) => asset(index)) }), false);
  assert.equal(isMarketsPayload({ ...payload, stats: { advancing: -1, declining: 0, coveredMarketCap: 10 } }), false);
  assert.equal(isMarketsPayload({ ...payload, pageCount: 2 }), false);
  assert.equal(isMarketsPayload({ ...payload, retryAfterSeconds: 901 }), false);
  assert.equal(isMarketAsset({ ...row, marketCap: -1 }), false);
});
