import assert from "node:assert/strict";
import test from "node:test";
import {
  buildCoinGeckoMarketsUrl,
  MARKET_ASSET_LIMIT,
  MARKET_PAGE_COUNT,
  MARKET_PAGE_NUMBERS,
  MARKET_PAGE_SIZE,
} from "./market-config";

test("requests a 1,000-asset universe as four pages of 250", () => {
  assert.equal(MARKET_ASSET_LIMIT, 1_000);
  assert.equal(MARKET_PAGE_SIZE, 250);
  assert.equal(MARKET_PAGE_COUNT, 4);
  assert.deepEqual([...MARKET_PAGE_NUMBERS], [1, 2, 3, 4]);
});

test("builds a public CoinGecko markets URL for the requested page", () => {
  const url = new URL(buildCoinGeckoMarketsUrl(3, false));
  assert.equal(url.origin, "https://api.coingecko.com");
  assert.equal(url.pathname, "/api/v3/coins/markets");
  assert.equal(url.searchParams.get("vs_currency"), "usd");
  assert.equal(url.searchParams.get("order"), "market_cap_desc");
  assert.equal(url.searchParams.get("per_page"), "250");
  assert.equal(url.searchParams.get("page"), "3");
  assert.equal(url.searchParams.get("sparkline"), "false");
  assert.equal(url.searchParams.get("price_change_percentage"), "24h,7d");
});

test("uses the Pro host when a Pro API key is configured", () => {
  const url = new URL(buildCoinGeckoMarketsUrl(1, true));
  assert.equal(url.origin, "https://pro-api.coingecko.com");
});

test("rejects pages outside the configured market universe", () => {
  assert.throws(() => buildCoinGeckoMarketsUrl(0, false), RangeError);
  assert.throws(() => buildCoinGeckoMarketsUrl(MARKET_PAGE_COUNT + 1, false), RangeError);
  assert.throws(() => buildCoinGeckoMarketsUrl(1.5, false), RangeError);
});
