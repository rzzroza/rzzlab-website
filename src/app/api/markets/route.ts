import { unstable_cache } from "next/cache";
import type { MarketAsset, MarketsPayload } from "@/lib/market-types";
import {
  buildCoinGeckoMarketsUrl,
  MARKET_ASSET_LIMIT,
  MARKET_PAGE_NUMBERS,
} from "@/lib/market-config";
import { parseRetryAfterSeconds } from "@/lib/retry-after";
import { isIsoDateTime } from "@/lib/iso-date";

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

function coinGeckoHeaders(): HeadersInit {
  const headers: Record<string, string> = { Accept: "application/json" };
  const key = process.env.COINGECKO_API_KEY?.trim();
  if (key) headers["x-cg-pro-api-key"] = key;
  return headers;
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function asNonNegativeNumber(value: unknown): number | null {
  const number = asNumber(value);
  return number !== null && number >= 0 ? number : null;
}

function asRank(value: unknown): number | null {
  const number = asNumber(value);
  return number !== null && Number.isInteger(number) && number > 0 ? number : null;
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function asDateString(value: unknown): string | null {
  const string = asString(value);
  if (!isIsoDateTime(string)) return null;
  return new Date(string).toISOString();
}

function toMarketAsset(value: unknown): MarketAsset | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const id = asString(row.id);
  const symbol = asString(row.symbol);
  const name = asString(row.name);
  const currentPrice = asNonNegativeNumber(row.current_price);
  if (!id || !symbol || !name || currentPrice === null || currentPrice <= 0) return null;

  return {
    id,
    symbol: symbol.toUpperCase(),
    name,
    marketCapRank: asRank(row.market_cap_rank),
    currentPrice,
    priceChange24h: asNumber(row.price_change_percentage_24h),
    priceChange7d: asNumber(row.price_change_percentage_7d_in_currency),
    marketCap: asNonNegativeNumber(row.market_cap),
    totalVolume: asNonNegativeNumber(row.total_volume),
    circulatingSupply: asNonNegativeNumber(row.circulating_supply),
    totalSupply: asNonNegativeNumber(row.total_supply),
    maxSupply: asNonNegativeNumber(row.max_supply),
    lastUpdated: asDateString(row.last_updated),
  };
}

async function fetchCoinGeckoPage(page: number): Promise<unknown[]> {
  let response: Response;
  try {
    response = await fetch(
      buildCoinGeckoMarketsUrl(page, Boolean(process.env.COINGECKO_API_KEY?.trim())),
      {
        headers: coinGeckoHeaders(),
        cache: "no-store",
        signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      }
    );
  } catch (error) {
    console.error(
      `[markets] CoinGecko page ${page} request failed:`,
      error instanceof Error ? error.name : "unknown error"
    );
    throw new MarketSourceError(
      "Sumber data pasar sementara tidak merespons. Coba lagi beberapa saat.",
      "upstream_unavailable"
    );
  }

  if (response.status === 429) {
    const retryAfterSeconds = parseRetryAfterSeconds(
      response.headers.get("retry-after"),
      { fallbackSeconds: 60, minSeconds: 30, maxSeconds: 900 }
    );
    console.warn(`[markets] CoinGecko rate limit reached on page ${page}`);
    throw new MarketSourceError(
      "Batas permintaan sumber data pasar sedang tercapai. Data terakhir tetap dapat digunakan.",
      "rate_limited",
      retryAfterSeconds
    );
  }

  if (!response.ok) {
    console.warn(`[markets] CoinGecko page ${page} returned HTTP ${response.status}`);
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

  return raw;
}

const getCachedMarkets = unstable_cache(
  async (): Promise<MarketsPayload> => {
    // CoinGecko caps this endpoint at 250 assets per page; fetch the four pages
    // together so a cold cache fill stays within the existing request timeout.
    const pages = await Promise.all(
      MARKET_PAGE_NUMBERS.map((page) => fetchCoinGeckoPage(page))
    );
    const assets: MarketAsset[] = [];
    const seenIds = new Set<string>();

    for (const page of pages) {
      for (const row of page) {
        const asset = toMarketAsset(row);
        if (!asset || seenIds.has(asset.id)) continue;
        seenIds.add(asset.id);
        assets.push(asset);
      }
    }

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
      requestedCount: MARKET_ASSET_LIMIT,
      pagesFetched: pages.length,
      complete: assets.length >= MARKET_ASSET_LIMIT,
      assets,
    };
  },
  ["coingecko-markets-top-1000-v1"],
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
