"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import type {
  MarketAsset,
  MarketsErrorPayload,
  MarketsPayload,
} from "@/lib/market-types";
import { isIsoDateTime } from "@/lib/iso-date";
import { MARKET_ASSET_LIMIT } from "@/lib/market-config";

type SortKey = "rank" | "marketCap" | "volume" | "change24h" | "change7d";
type SortDirection = "asc" | "desc";
type DirectionFilter = "all" | "gainers" | "decliners";
type ActiveSignal = { id: string; symbol: string; direction: "LONG" | "SHORT" };

const PAGE_SIZE = 25;
const REFRESH_INTERVAL_MS = 60_000;

const usdCompact = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 2,
});
const numberCompact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 2,
});

function formatUsd(value: number | null, compact = false): string {
  if (value === null) return "—";
  if (compact) return usdCompact.format(value);
  if (value >= 1_000) return usdCompact.format(value);
  return `$${new Intl.NumberFormat("en-US", { maximumSignificantDigits: 6 }).format(value)}`;
}

function formatCount(value: number | null): string {
  return value === null ? "—" : numberCompact.format(value);
}

function formatPercent(value: number | null): string {
  if (value === null) return "—";
  return `${value > 0 ? "+" : ""}${value.toFixed(2)}%`;
}

function percentColor(value: number | null): string {
  if (value === null || value === 0) return "text-ink-300";
  return value > 0 ? "text-signal-long" : "text-signal-short";
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

function ageLabel(value: string): string {
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return "waktu tidak diketahui";
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60_000));
  if (minutes < 1) return "baru saja";
  if (minutes < 60) return `${minutes} mnt lalu`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;
  return `${Math.floor(hours / 24)} hari lalu`;
}

function StatCard({
  label,
  value,
  detail,
  accent = false,
}: {
  label: string;
  value: string;
  detail: string;
  accent?: boolean;
}) {
  return (
    <section className="rounded-lg border border-base-700 bg-base-800/70 p-4 sm:p-5">
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-300">{label}</p>
      <p className={`mt-3 font-mono text-2xl font-medium tabular-nums sm:text-3xl ${accent ? "text-signal-long" : "text-ink-100"}`}>
        {value}
      </p>
      <p className="mt-2 text-xs leading-5 text-ink-300">{detail}</p>
    </section>
  );
}

function SkeletonRows() {
  return (
    <div className="space-y-2 p-4" aria-label="Memuat data pasar">
      {Array.from({ length: 7 }, (_, index) => (
        <div key={index} className="flex items-center gap-4 rounded-md border border-base-700/70 p-3">
          <span className="h-4 w-8 animate-pulse motion-reduce:animate-none rounded bg-base-700" />
          <span className="h-9 w-9 animate-pulse motion-reduce:animate-none rounded-full bg-base-700" />
          <span className="h-4 flex-1 animate-pulse motion-reduce:animate-none rounded bg-base-700" />
          <span className="h-4 w-24 animate-pulse motion-reduce:animate-none rounded bg-base-700" />
          <span className="h-4 w-16 animate-pulse motion-reduce:animate-none rounded bg-base-700" />
        </div>
      ))}
      <span className="sr-only">Sedang meminta data pasar dari CoinGecko.</span>
    </div>
  );
}

function SortHeader({
  label,
  sortKey,
  currentSort,
  onSort,
  align = "left",
}: {
  label: string;
  sortKey: SortKey;
  currentSort: { key: SortKey; direction: SortDirection };
  onSort: (key: SortKey) => void;
  align?: "left" | "right";
}) {
  const active = currentSort.key === sortKey;
  const ariaSort = active
    ? currentSort.direction === "asc"
      ? "ascending"
      : "descending"
    : "none";
  const SortIcon = active
    ? currentSort.direction === "asc"
      ? ArrowUp
      : ArrowDown
    : ArrowUpDown;

  return (
    <th scope="col" aria-sort={ariaSort} className={`px-4 py-3 font-medium ${align === "right" ? "text-right" : "text-left"}`}>
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className="inline-flex min-h-8 items-center gap-1.5 rounded text-left transition-colors hover:text-ink-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal-long"
        aria-label={`Urutkan berdasarkan ${label}${active ? currentSort.direction === "asc" ? ", urutan naik" : ", urutan turun" : ""}`}
      >
        {label}
        <SortIcon aria-hidden="true" className="h-3 w-3" />
      </button>
    </th>
  );
}

function SignalBadge({ signal, ambiguous = false }: { signal?: ActiveSignal; ambiguous?: boolean }) {
  if (ambiguous) {
    return <span className="text-xs text-yellow-300" title="Ticker tidak unik; sinyal tidak dicocokkan otomatis">Ambigu</span>;
  }
  if (!signal) return <span className="text-xs text-ink-400" title="Tidak ada sinyal aktif">—</span>;
  const isLong = signal.direction === "LONG";
  return (
    <Link
      href={`/signals/${encodeURIComponent(signal.id)}`}
      className={`inline-flex min-h-8 items-center rounded-full border px-2.5 font-mono text-[10px] font-medium tracking-wide transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal-long ${isLong ? "border-signal-long/30 bg-signal-long/10 text-signal-long hover:bg-signal-long/15" : "border-signal-short/30 bg-signal-short/10 text-signal-short hover:bg-signal-short/15"}`}
      aria-label={`Buka sinyal aktif ${signal.direction} ${signal.symbol}`}
    >
      {signal.direction}
    </Link>
  );
}

function AssetName({ asset }: { asset: MarketAsset }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-base-600 bg-base-800 font-mono text-[10px] font-medium text-ink-200">
        {asset.symbol.slice(0, 3)}
      </span>
      <span className="min-w-0">
        <span className="block truncate font-medium text-ink-100">{asset.name}</span>
        <span className="mt-0.5 block font-mono text-[10px] uppercase tracking-wider text-ink-300">{asset.symbol}</span>
      </span>
    </div>
  );
}

function MarketCard({
  asset,
  signal,
  ambiguous,
}: {
  asset: MarketAsset;
  signal?: ActiveSignal;
  ambiguous: boolean;
}) {
  return (
    <article className="rounded-lg border border-base-700 bg-base-800/50 p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="w-7 shrink-0 font-mono text-xs tabular-nums text-ink-400">{asset.marketCapRank ?? "—"}</span>
          <AssetName asset={asset} />
        </div>
        <a
          href={`https://www.coingecko.com/en/coins/${encodeURIComponent(asset.id)}`}
          target="_blank"
          rel="noreferrer"
          aria-label={`Detail ${asset.name} di CoinGecko (membuka tab baru)`}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-ink-300 hover:bg-base-700 hover:text-ink-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-signal-long"
        >
          <ExternalLink aria-hidden="true" className="h-4 w-4" />
        </a>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3 border-t border-base-700 pt-3 text-xs">
        <div>
          <p className="text-ink-400">Harga</p>
          <p className="mt-1 font-mono tabular-nums text-ink-100">{formatUsd(asset.currentPrice)}</p>
        </div>
        <div>
          <p className="text-ink-400">24 jam / 7 hari</p>
          <p className="mt-1 flex gap-2 font-mono tabular-nums">
            <span className={percentColor(asset.priceChange24h)}>{formatPercent(asset.priceChange24h)}</span>
            <span className={percentColor(asset.priceChange7d)}>{formatPercent(asset.priceChange7d)}</span>
          </p>
        </div>
        <div>
          <p className="text-ink-400">Market cap</p>
          <p className="mt-1 font-mono tabular-nums text-ink-100">{formatUsd(asset.marketCap, true)}</p>
        </div>
        <div>
          <p className="text-ink-400">Volume 24 jam</p>
          <p className="mt-1 font-mono tabular-nums text-ink-100">{formatUsd(asset.totalVolume, true)}</p>
        </div>
        <div className="col-span-2 flex items-center justify-between border-t border-base-700 pt-3">
          <span className="text-ink-400">Sinyal aktif</span>
          <SignalBadge signal={signal} ambiguous={ambiguous} />
        </div>
      </div>
    </article>
  );
}

function TableCell({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <td className={`whitespace-nowrap px-4 py-3.5 ${className}`}>{children}</td>;
}

export function MarketDashboard({
  activeSignals,
  signalFeedAvailable,
}: {
  activeSignals: ActiveSignal[];
  signalFeedAvailable: boolean;
}) {
  const [payload, setPayload] = useState<MarketsPayload | null>(null);
  const payloadRef = useRef<MarketsPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const cooldownUntilRef = useRef(0);
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [query, setQuery] = useState("");
  const [directionFilter, setDirectionFilter] = useState<DirectionFilter>("all");
  const [minimumVolume, setMinimumVolume] = useState(0);
  const [sort, setSort] = useState<{ key: SortKey; direction: SortDirection }>({
    key: "rank",
    direction: "asc",
  });
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (cooldownUntil <= 0) return;
    const timeout = window.setTimeout(() => {
      cooldownUntilRef.current = 0;
      setCooldownUntil(0);
    }, Math.max(0, cooldownUntil - Date.now()));
    return () => window.clearTimeout(timeout);
  }, [cooldownUntil]);

  useEffect(() => {
    let mounted = true;
    let requestInFlight = false;
    const controller = new AbortController();

    const loadMarkets = async () => {
      if (requestInFlight || document.visibilityState === "hidden") return;
      if (cooldownUntilRef.current > Date.now()) return;
      if (cooldownUntilRef.current > 0) {
        cooldownUntilRef.current = 0;
        setCooldownUntil(0);
      }
      requestInFlight = true;
      if (payloadRef.current) setRefreshing(true);
      else setLoading(true);

      try {
        const response = await fetch("/api/markets", {
          cache: "no-store",
          signal: controller.signal,
          headers: { Accept: "application/json" },
        });
        const body = (await response.json()) as unknown;
        if (!response.ok) {
          const apiError = body && typeof body === "object" ? body as MarketsErrorPayload : null;
          if (apiError?.code === "rate_limited") {
            const requestedSeconds = Number(apiError.retryAfterSeconds);
            const retrySeconds = Number.isFinite(requestedSeconds) && requestedSeconds > 0
              ? Math.min(Math.ceil(requestedSeconds), 900)
              : 60;
            const until = Date.now() + retrySeconds * 1000;
            cooldownUntilRef.current = until;
            setCooldownUntil(until);
          }
          throw new Error(apiError?.message || "Data pasar belum dapat dimuat.");
        }
        const result = body as MarketsPayload;
        if (
          !Array.isArray(result.assets) ||
          !isIsoDateTime(result.fetchedAt) ||
          !Number.isInteger(result.requestedCount) ||
          result.requestedCount < 1 ||
          !Number.isInteger(result.pagesFetched) ||
          result.pagesFetched < 1 ||
          typeof result.complete !== "boolean"
        ) {
          throw new Error("Format data pasar tidak sesuai.");
        }
        if (mounted) {
          cooldownUntilRef.current = 0;
          setCooldownUntil(0);
          payloadRef.current = result;
          setPayload(result);
          setError(null);
        }
      } catch (caught) {
        if (mounted && !controller.signal.aborted) {
          setError(caught instanceof Error ? caught.message : "Koneksi ke data pasar gagal.");
        }
      } finally {
        requestInFlight = false;
        if (mounted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    };

    void loadMarkets();
    const interval = window.setInterval(() => void loadMarkets(), REFRESH_INTERVAL_MS);
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") void loadMarkets();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      mounted = false;
      controller.abort();
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [refreshKey]);

  const assets = useMemo(() => payload?.assets ?? [], [payload]);
  const { signalBySymbol, ambiguousSignalSymbols } = useMemo(() => {
    const assetCounts = new Map<string, number>();
    const signalGroups = new Map<string, ActiveSignal[]>();
    for (const asset of assets) {
      const symbol = asset.symbol.toUpperCase();
      assetCounts.set(symbol, (assetCounts.get(symbol) ?? 0) + 1);
    }
    for (const signal of activeSignals) {
      const symbol = signal.symbol.toUpperCase();
      signalGroups.set(symbol, [...(signalGroups.get(symbol) ?? []), signal]);
    }
    const matches = new Map<string, ActiveSignal>();
    const ambiguous = new Set<string>();
    for (const [symbol, signals] of signalGroups) {
      if (signals.length !== 1 || assetCounts.get(symbol) !== 1) ambiguous.add(symbol);
      else matches.set(symbol, signals[0]);
    }
    return { signalBySymbol: matches, ambiguousSignalSymbols: ambiguous };
  }, [activeSignals, assets]);

  const filteredAssets = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const filtered = assets.filter((asset) => {
      if (
        normalizedQuery &&
        !asset.name.toLowerCase().includes(normalizedQuery) &&
        !asset.symbol.toLowerCase().includes(normalizedQuery)
      ) return false;
      if (directionFilter === "gainers" && !(asset.priceChange24h !== null && asset.priceChange24h > 0)) return false;
      if (directionFilter === "decliners" && !(asset.priceChange24h !== null && asset.priceChange24h < 0)) return false;
      if (minimumVolume > 0 && !(asset.totalVolume !== null && asset.totalVolume >= minimumVolume)) return false;
      return true;
    });

    const sortValue = (asset: MarketAsset): number | null => {
      switch (sort.key) {
        case "rank": return asset.marketCapRank;
        case "marketCap": return asset.marketCap;
        case "volume": return asset.totalVolume;
        case "change24h": return asset.priceChange24h;
        case "change7d": return asset.priceChange7d;
      }
    };

    filtered.sort((left, right) => {
      const leftValue = sortValue(left);
      const rightValue = sortValue(right);
      if (leftValue === null && rightValue === null) return left.symbol.localeCompare(right.symbol);
      if (leftValue === null) return 1;
      if (rightValue === null) return -1;
      const difference = leftValue - rightValue;
      return sort.direction === "asc" ? difference : -difference;
    });
    return filtered;
  }, [assets, directionFilter, minimumVolume, query, sort]);

  const pageCount = Math.max(1, Math.ceil(filteredAssets.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const pageAssets = filteredAssets.slice(startIndex, startIndex + PAGE_SIZE);
  const advancing = assets.filter((asset) => asset.priceChange24h !== null && asset.priceChange24h > 0).length;
  const declining = assets.filter((asset) => asset.priceChange24h !== null && asset.priceChange24h < 0).length;
  const coveredMarketCap = assets.reduce((sum, asset) => sum + (asset.marketCap ?? 0), 0);
  const freshnessMs = payload ? Math.max(0, Date.now() - new Date(payload.fetchedAt).getTime()) : 0;
  const isStale = freshnessMs > 180_000;
  const freshness = payload ? `${ageLabel(payload.fetchedAt)} · ${formatDate(payload.fetchedAt)}` : "Menunggu data";

  const changeSort = (key: SortKey) => {
    setPage(1);
    setSort((previous) =>
      previous.key === key
        ? { key, direction: previous.direction === "asc" ? "desc" : "asc" }
        : { key, direction: key === "rank" ? "asc" : "desc" }
    );
  };

  const changeFilter = (value: DirectionFilter) => {
    setDirectionFilter(value);
    setPage(1);
  };

  const errorBanner = error && (
    <div role="alert" className="mb-5 flex flex-col gap-2 rounded-lg border border-signal-neutral/35 bg-signal-neutral/5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm leading-5 text-ink-200">
        {error}{payload ? " Menampilkan data terakhir yang berhasil dimuat." : ""}
        {cooldownUntil > 0 ? " Sumber meminta jeda; percobaan ulang ditahan sementara." : ""}
      </p>
      <button
        type="button"
        onClick={() => setRefreshKey((value) => value + 1)}
        disabled={cooldownUntil > 0}
        className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-md border border-base-600 px-3 text-xs font-medium text-ink-100 hover:bg-base-700 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-signal-long"
      >
        Coba lagi
      </button>
    </div>
  );

  return (
    <main id="market-main" className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10">
      <div className="mb-7 flex flex-col gap-5 border-b border-base-700 pb-7 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-signal-long">Market universe / 01</p>
          <h1 className="page-title mt-3">Markets, in focus.</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-ink-300 sm:text-base">
            Pantau hingga {MARKET_ASSET_LIMIT.toLocaleString("id-ID")} aset teratas berdasarkan kapitalisasi pasar. Katalog pasar terpisah dari setup trading aktif; bukan rekomendasi entry.
          </p>
        </div>
        <Link
          href="/signals"
          className="inline-flex min-h-11 items-center justify-center rounded-md border border-base-600 px-4 text-sm font-medium text-ink-100 transition-colors hover:border-signal-long/60 hover:bg-base-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal-long"
        >
          Lihat sinyal aktif <span className="ml-2 font-mono text-xs text-ink-300">{signalFeedAvailable ? activeSignals.length : "—"}</span>
        </Link>
      </div>

      <div className="mb-4 flex flex-col gap-2 rounded-lg border border-base-700 bg-base-800/40 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${error ? "bg-signal-neutral" : payload && !isStale ? "bg-signal-long" : "bg-ink-400"}`} />
          <p role="status" aria-live="polite" className="text-xs text-ink-200">
            {error ? "Data pasar mengalami gangguan" : loading ? "Mengambil data pasar…" : isStale ? "Data pasar mungkin sudah usang" : refreshing ? "Memperbarui data pasar…" : "Data pasar tersedia"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] uppercase tracking-wider text-ink-300">
          <span>{payload ? `${payload.source} · USD` : "CoinGecko · USD"}</span>
          <span className="hidden text-base-600 sm:inline" aria-hidden="true">/</span>
          <span>{payload ? `Diambil ${freshness}` : freshness}</span>
          <button
            type="button"
            onClick={() => setRefreshKey((value) => value + 1)}
            disabled={refreshing || loading || cooldownUntil > 0}
            aria-label={cooldownUntil > 0 ? "Tunggu jeda rate limit sebelum memuat ulang" : "Periksa pembaruan data pasar; cache server sekitar 60 detik"}
            title="Permintaan mengikuti cache server sekitar 60 detik"
            className="ml-auto inline-flex min-h-10 min-w-10 items-center justify-center rounded-md border border-base-600 text-ink-200 transition-colors hover:bg-base-700 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-signal-long"
          >
            <RefreshCw aria-hidden="true" className={`h-3.5 w-3.5 ${refreshing ? "animate-spin motion-reduce:animate-none" : ""}`} />
          </button>
        </div>
      </div>

      {errorBanner}

      <div className="mb-8 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          label="Universe"
          value={payload ? assets.length.toLocaleString("id-ID") : "—"}
          detail={
            payload
              ? payload.complete
                ? `Target ${payload.requestedCount.toLocaleString("id-ID")} aset termuat`
                : `${assets.length.toLocaleString("id-ID")} data valid; target ${payload.requestedCount.toLocaleString("id-ID")}`
              : `Top ${MARKET_ASSET_LIMIT.toLocaleString("id-ID")} menurut market cap`
          }
          accent
        />
        <StatCard label="Coverage cap" value={payload ? formatUsd(coveredMarketCap, true) : "—"} detail="Akumulasi market cap aset yang tercakup" />
        <StatCard label="Breadth 24 jam" value={payload ? `${advancing} / ${declining}` : "—"} detail="Aset naik / turun; data tanpa perubahan dikecualikan" />
        <StatCard label="Sinyal aktif" value={signalFeedAvailable ? String(activeSignals.length) : "—"} detail={signalFeedAvailable ? "Setup aktif yang dipublikasikan terpisah" : "Feed sinyal sedang tidak tersedia"} />
      </div>

      <section aria-labelledby="asset-list-title" className="overflow-hidden rounded-lg border border-base-700 bg-base-800/30">
        <div className="flex flex-col gap-4 border-b border-base-700 p-4 sm:p-5 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <h2 id="asset-list-title" className="text-lg font-semibold text-ink-100">Asset monitor</h2>
            <p className="mt-1 text-xs leading-5 text-ink-300">Harga, momentum, kapitalisasi, volume, suplai, dan setup aktif.</p>
          </div>
          <div className="grid gap-2 sm:grid-cols-[minmax(220px,1fr)_150px_160px] xl:min-w-[570px]">
            <div className="relative">
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <label className="sr-only" htmlFor="market-search">Cari nama atau ticker</label>
              <input
                id="market-search"
                type="search"
                value={query}
                onChange={(event) => { setQuery(event.target.value); setPage(1); }}
                placeholder="Cari aset atau ticker…"
                className="h-11 w-full rounded-md border border-base-700 bg-base-900 pl-9 pr-9 text-sm text-ink-100 placeholder:text-ink-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-signal-long"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => { setQuery(""); setPage(1); }}
                  aria-label="Hapus pencarian"
                  className="absolute right-1 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded text-ink-300 hover:text-ink-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-signal-long"
                >
                  <X aria-hidden="true" className="h-4 w-4" />
                </button>
              )}
            </div>
            <div>
              <label className="sr-only" htmlFor="market-volume-filter">Filter volume minimum</label>
              <select
                id="market-volume-filter"
                value={minimumVolume}
                onChange={(event) => { setMinimumVolume(Number(event.target.value)); setPage(1); }}
                className="h-11 w-full rounded-md border border-base-700 bg-base-900 px-3 text-sm text-ink-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-signal-long"
              >
                <option value={0}>Semua volume</option>
                <option value={1_000_000}>Volume ≥ $1 jt</option>
                <option value={10_000_000}>Volume ≥ $10 jt</option>
                <option value={100_000_000}>Volume ≥ $100 jt</option>
              </select>
            </div>
            <div>
              <label className="sr-only" htmlFor="market-sort">Urutkan aset</label>
              <select
                id="market-sort"
                value={`${sort.key}:${sort.direction}`}
                onChange={(event) => {
                  const [key, direction] = event.target.value.split(":") as [SortKey, SortDirection];
                  setSort({ key, direction });
                  setPage(1);
                }}
                className="h-11 w-full rounded-md border border-base-700 bg-base-900 px-3 text-sm text-ink-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-signal-long"
              >
                <option value="rank:asc">Market cap rank</option>
                <option value="marketCap:desc">Market cap terbesar</option>
                <option value="volume:desc">Volume terbesar</option>
                <option value="change24h:desc">Perubahan 24j tertinggi</option>
                <option value="change24h:asc">Perubahan 24j terendah</option>
                <option value="change7d:desc">Perubahan 7 hari tertinggi</option>
                <option value="change7d:asc">Perubahan 7 hari terendah</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-b border-base-700 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter arah perubahan harga 24 jam">
            {(["all", "gainers", "decliners"] as const).map((value) => {
              const label = value === "all" ? "Semua aset" : value === "gainers" ? "Naik 24j" : "Turun 24j";
              const active = directionFilter === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => changeFilter(value)}
                  className={`min-h-9 rounded-full border px-3 text-xs transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-signal-long ${active ? "border-base-600 bg-base-700 text-ink-100" : "border-base-700 text-ink-300 hover:bg-base-800 hover:text-ink-100"}`}
                >
                  {label}
                </button>
              );
            })}
          </div>
          <p className="font-mono text-xs tabular-nums text-ink-300" aria-live="polite">
            {payload ? `${filteredAssets.length.toLocaleString("id-ID")} aset cocok` : "Menunggu data aset"}
          </p>
        </div>

        {loading && !payload ? (
          <SkeletonRows />
        ) : !payload ? (
          <div className="px-5 py-16 text-center">
            <p className="text-sm font-medium text-ink-100">Data pasar belum dapat dimuat</p>
            <p className="mt-2 text-sm text-ink-300">Sumber CoinGecko mungkin membatasi permintaan atau sedang tidak tersedia.</p>
            <button
              type="button"
              onClick={() => setRefreshKey((value) => value + 1)}
              disabled={cooldownUntil > 0}
              className="mt-5 inline-flex min-h-11 items-center justify-center rounded-md border border-base-600 px-4 text-sm text-ink-100 hover:bg-base-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-signal-long"
            >
              Coba muat lagi
            </button>
          </div>
        ) : filteredAssets.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <p className="text-sm font-medium text-ink-100">Tidak ada aset yang cocok</p>
            <p className="mt-2 text-sm text-ink-300">Ubah pencarian atau longgarkan filter yang dipilih.</p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[1120px] border-collapse text-left text-xs">
                <caption className="sr-only">Aset crypto dari CoinGecko, diurutkan dan difilter pada browser.</caption>
                <thead className="bg-base-900/70 font-mono text-[10px] uppercase tracking-wider text-ink-300">
                  <tr>
                    <SortHeader label="#" sortKey="rank" currentSort={sort} onSort={changeSort} />
                    <th scope="col" className="px-4 py-3 font-medium">Aset</th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">Harga</th>
                    <SortHeader label="24 jam" sortKey="change24h" currentSort={sort} onSort={changeSort} align="right" />
                    <SortHeader label="7 hari" sortKey="change7d" currentSort={sort} onSort={changeSort} align="right" />
                    <SortHeader label="Market cap" sortKey="marketCap" currentSort={sort} onSort={changeSort} align="right" />
                    <SortHeader label="Volume 24j" sortKey="volume" currentSort={sort} onSort={changeSort} align="right" />
                    <th scope="col" className="px-4 py-3 text-right font-medium">Suplai beredar</th>
                    <th scope="col" className="px-4 py-3 text-left font-medium">Sinyal aktif</th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">Info</th>
                  </tr>
                </thead>
                <tbody>
                  {pageAssets.map((asset) => (
                    <tr key={asset.id} className="border-t border-base-700/80 transition-colors hover:bg-base-800/70">
                      <TableCell className="font-mono tabular-nums text-ink-400">{asset.marketCapRank ?? "—"}</TableCell>
                      <TableCell><AssetName asset={asset} /></TableCell>
                      <TableCell className="text-right font-mono tabular-nums text-ink-100">{formatUsd(asset.currentPrice)}</TableCell>
                      <TableCell className={`text-right font-mono tabular-nums ${percentColor(asset.priceChange24h)}`}>{formatPercent(asset.priceChange24h)}</TableCell>
                      <TableCell className={`text-right font-mono tabular-nums ${percentColor(asset.priceChange7d)}`}>{formatPercent(asset.priceChange7d)}</TableCell>
                      <TableCell className="text-right font-mono tabular-nums text-ink-200">{formatUsd(asset.marketCap, true)}</TableCell>
                      <TableCell className="text-right font-mono tabular-nums text-ink-200">{formatUsd(asset.totalVolume, true)}</TableCell>
                      <TableCell className="text-right font-mono tabular-nums text-ink-300">{formatCount(asset.circulatingSupply)}</TableCell>
                      <TableCell><SignalBadge signal={signalBySymbol.get(asset.symbol.toUpperCase())} ambiguous={ambiguousSignalSymbols.has(asset.symbol.toUpperCase())} /></TableCell>
                      <TableCell className="text-right">
                        <a
                          href={`https://www.coingecko.com/en/coins/${encodeURIComponent(asset.id)}`}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Detail ${asset.name} di CoinGecko (membuka tab baru)`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-md text-ink-300 hover:bg-base-700 hover:text-ink-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-signal-long"
                        >
                          <ExternalLink aria-hidden="true" className="h-4 w-4" />
                        </a>
                      </TableCell>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid gap-3 p-3 md:hidden">
              {pageAssets.map((asset) => (
                <MarketCard key={asset.id} asset={asset} signal={signalBySymbol.get(asset.symbol.toUpperCase())} ambiguous={ambiguousSignalSymbols.has(asset.symbol.toUpperCase())} />
              ))}
            </div>
          </>
        )}

        {payload && filteredAssets.length > 0 && (
          <div className="flex flex-col gap-3 border-t border-base-700 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <p className="text-xs text-ink-300">
              Menampilkan <span className="font-mono tabular-nums text-ink-100">{startIndex + 1}–{Math.min(startIndex + PAGE_SIZE, filteredAssets.length)}</span> dari <span className="font-mono tabular-nums text-ink-100">{filteredAssets.length}</span> aset
            </p>
            <nav aria-label="Pagination aset" className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={currentPage <= 1}
                aria-label="Halaman sebelumnya"
                className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-base-700 text-ink-200 hover:bg-base-800 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-signal-long"
              >
                <ChevronLeft aria-hidden="true" className="h-4 w-4" />
              </button>
              <span className="min-w-20 text-center font-mono text-xs tabular-nums text-ink-200">{currentPage} / {pageCount}</span>
              <button
                type="button"
                onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
                disabled={currentPage >= pageCount}
                aria-label="Halaman berikutnya"
                className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-base-700 text-ink-200 hover:bg-base-800 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-signal-long"
              >
                <ChevronRight aria-hidden="true" className="h-4 w-4" />
              </button>
            </nav>
          </div>
        )}
      </section>

      <div className="mt-5 grid gap-3 lg:grid-cols-2">
        <section className="rounded-lg border border-base-700 p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-ink-300">Kebijakan sinyal</p>
          <p className="mt-2 text-sm leading-6 text-ink-300">
            Universe pasar bukan sinyal entry. Kolom sinyal hanya menautkan setup aktif yang sudah ada di feed; halaman ini tidak membuat atau mempublikasikan sinyal.
          </p>
        </section>
        <section className="rounded-lg border border-base-700 p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-ink-300">Sumber & batas data</p>
          <p className="mt-2 text-sm leading-6 text-ink-300">
            Harga, market cap, volume, dan suplai disediakan oleh <a href="https://www.coingecko.com" target="_blank" rel="noreferrer" className="text-ink-100 underline decoration-base-600 underline-offset-4 hover:decoration-signal-long focus-visible:outline focus-visible:outline-2 focus-visible:outline-signal-long">CoinGecko</a>; refresh memakai cache server sekitar 60 detik. Nilai USD, bukan harga tick-by-tick.
          </p>
        </section>
      </div>
    </main>
  );
}
