export interface MarketAsset {
  id: string;
  symbol: string;
  name: string;
  marketCapRank: number | null;
  currentPrice: number;
  priceChange24h: number | null;
  priceChange7d: number | null;
  marketCap: number | null;
  totalVolume: number | null;
  circulatingSupply: number | null;
  totalSupply: number | null;
  maxSupply: number | null;
  lastUpdated: string | null;
}

export interface MarketsPayload {
  source: "CoinGecko";
  currency: "USD";
  fetchedAt: string;
  requestedCount: number;
  pagesFetched: number;
  complete: boolean;
  assets: MarketAsset[];
}

export interface MarketsErrorPayload {
  code: "rate_limited" | "upstream_unavailable" | "invalid_response";
  message: string;
  retryAfterSeconds?: number;
}
