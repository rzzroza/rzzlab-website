import { unstable_cache } from "next/cache";
import type { MarketAsset, MarketsPayload } from "@/lib/market-types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const CACHE_SECONDS = 60;
const UPSTREAM_TIMEOUT_MS = 10_000;

class MarketSourceError extends Error {
  constructor(
    message: string,
    readonly code: "rate_limited" | "upstream_unavailable" | "invalid_response",
    readonly retryAfterSeconds?: number
  ) {
    super(message);
    this.name = "MarketSourceError";
  }
}

function coinGeckoUrl(): string {
  const url = new URL(
    process.env.COINGECKO_API_KEY
      ? "https://pro-api.coingecko.com/api/v3/coins/markets"
      : "https://api.coingecko.com/api/v3/coins/markets"
  );
  url.searchParams.set("vs_currency", "usd");
  url.searchParams.set("order", "market_cap_desc");
  url.searchParams.set("per_page", "250");
  url.searchParams.set("page", "1");
  url.searchParams.set("sparkline", "false");
  url.searchParams.set("price_change_percentage", "24h,7d");
  return url.toString();
}

function coinGeckoHeaders(): HeadersInit {
  const headers: Record<string, string> = { Accept: "application/json" };
  const key = process.env.COINGECKO_API_KEY?.trim();
  if (key) headers["x-cg-pro-api-key"] = key;
  return headers;
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function toMarketAsset(value: unknown): MarketAsset | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const id = asString(row.id);
  const symbol = asString(row.symbol);
  const name = asString(row.name);
  const currentPrice = asNumber(row.current_price);
  if (!id || !symbol || !name || currentPrice === null) return null;

  return {
    id,
    symbol: symbol.toUpperCase(),
    name,
    marketCapRank: asNumber(row.market_cap_rank),
    currentPrice,
    priceChange24h: asNumber(row.price_change_percentage_24h),
    priceChange7d: asNumber(row.price_change_percentage_7d_in_currency),
    marketCap: asNumber(row.market_cap),
    totalVolume: asNumber(row.total_volume),
    circulatingSupply: asNumber(row.circulating_supply),
    totalSupply: asNumber(row.total_supply),
    maxSupply: asNumber(row.max_supply),
    lastUpdated: asString(row.last_updated),
  };
}

const getCachedMarkets = unstable_cache(
  async (): Promise<MarketsPayload> => {
    let response: Response;
    try {
      response = await fetch(coinGeckoUrl(), {
        headers: coinGeckoHeaders(),
        cache: "no-store",
        signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      });
    } catch (error) {
      console.error(
        "[markets] CoinGecko request failed:",
        error instanceof Error ? error.name : "unknown error"
      );
      throw new MarketSourceError(
        "Sumber data pasar sementara tidak merespons. Coba lagi beberapa saat.",
        "upstream_unavailable"
      );
    }

    if (response.status === 429) {
      const rawRetryAfter = Number(response.headers.get("retry-after"));
      const retryAfterSeconds = Number.isFinite(rawRetryAfter)
        ? Math.min(Math.max(rawRetryAfter, 30), 900)
        : 60;
      console.warn("[markets] CoinGecko rate limit reached");
      throw new MarketSourceError(
        "Batas permintaan sumber data pasar sedang tercapai. Data terakhir tetap dapat digunakan.",
        "rate_limited",
        retryAfterSeconds
      );
    }

    if (!response.ok) {
      console.warn(`[markets] CoinGecko returned HTTP ${response.status}`);
      throw new MarketSourceError(
        "Sumber data pasar sedang bermasalah. Coba lagi beberapa saat.",
        "upstream_unavailable"
      );
    }

    let raw: unknown;
    try {
      raw = await response.json();
    } catch {
      throw new MarketSourceError(
        "Respons sumber data pasar tidak dapat dibaca.",
        "invalid_response"
      );
    }

    if (!Array.isArray(raw)) {
      throw new MarketSourceError(
        "Format respons sumber data pasar tidak sesuai.",
        "invalid_response"
      );
    }

    const assets = raw.map(toMarketAsset).filter((asset): asset is MarketAsset => asset !== null);
    if (assets.length === 0) {
      throw new MarketSourceError(
        "Belum ada data aset pasar yang valid dari sumber.",
        "invalid_response"
      );
    }

    return {
      source: "CoinGecko",
      currency: "USD",
      fetchedAt: new Date().toISOString(),
      assets,
    };
  },
  ["coingecko-markets-top-250-v1"],
  { revalidate: CACHE_SECONDS, tags: ["coingecko-markets"] }
);

export async function GET() {
  try {
    const markets = await getCachedMarkets();
    return Response.json(markets, {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (error) {
    const isSourceError = error instanceof MarketSourceError;
    const code = isSourceError ? error.code : "upstream_unavailable";
    const message = isSourceError
      ? error.message
      : "Data pasar sementara tidak tersedia. Coba lagi nanti.";
    const retryAfterSeconds = isSourceError ? error.retryAfterSeconds : undefined;
    const status = code === "invalid_response" ? 502 : 503;

    return Response.json(
      { code, message, ...(retryAfterSeconds ? { retryAfterSeconds } : {}) },
      {
        status,
        headers: {
          "Cache-Control": "no-store",
          ...(retryAfterSeconds
            ? { "Retry-After": String(retryAfterSeconds) }
            : {}),
        },
      }
    );
  }
}
