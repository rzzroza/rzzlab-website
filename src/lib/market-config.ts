export const MARKET_ASSET_LIMIT = 1_000;
export const MARKET_PAGE_SIZE = 250;
export const MARKET_PAGE_COUNT = Math.ceil(MARKET_ASSET_LIMIT / MARKET_PAGE_SIZE);
export const MARKET_PAGE_NUMBERS: readonly number[] = Object.freeze(
  Array.from({ length: MARKET_PAGE_COUNT }, (_, index) => index + 1)
);

export function buildCoinGeckoMarketsUrl(page: number, useProApi: boolean): string {
  if (!Number.isInteger(page) || page < 1 || page > MARKET_PAGE_COUNT) {
    throw new RangeError(`CoinGecko markets page must be between 1 and ${MARKET_PAGE_COUNT}.`);
  }

  const url = new URL(
    useProApi
      ? "https://pro-api.coingecko.com/api/v3/coins/markets"
      : "https://api.coingecko.com/api/v3/coins/markets"
  );
  url.searchParams.set("vs_currency", "usd");
  url.searchParams.set("order", "market_cap_desc");
  url.searchParams.set("per_page", String(MARKET_PAGE_SIZE));
  url.searchParams.set("page", String(page));
  url.searchParams.set("sparkline", "false");
  url.searchParams.set("price_change_percentage", "24h,7d");
  return url.toString();
}
