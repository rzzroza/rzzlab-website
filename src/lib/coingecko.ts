/**
 * CoinGecko free API — fallback when Binance is unavailable.
 * Optional: COINGECKO_API_KEY for higher limits.
 *
 * Uses a symbol-to-ID map for signal price lookups, separate from the Markets
 * universe. Requests are chunked (100 IDs/request, 500ms pacing, exponential
 * 429 retry backoff) to stay safely within free-tier rate limits.
 */

import type { LivePrice } from "./types";
import { chunkArray, delay } from "./utils";
import { parseRetryAfterSeconds } from "./retry-after";

const CHUNK_SIZE = 100;
const CHUNK_DELAY_MS = 500;
const INITIAL_BACKOFF_MS = 1500;
const MAX_RETRIES = 2;
const REQUEST_TIMEOUT_MS = 5_000;

export const SYMBOL_TO_ID: Record<string, string> = {
  // Core majors & top L1s
  BTC: "bitcoin",
  ETH: "ethereum",
  USDT: "tether",
  USDC: "usd-coin",
  BNB: "binancecoin",
  SOL: "solana",
  XRP: "ripple",
  ADA: "cardano",
  DOGE: "dogecoin",
  TRX: "tron",
  AVAX: "avalanche-2",
  TON: "the-open-network",
  SHIB: "shiba-inu",
  DOT: "polkadot",
  LINK: "chainlink",
  BCH: "bitcoin-cash",
  NEAR: "near",
  SUI: "sui",
  LTC: "litecoin",
  UNI: "uniswap",
  LEO: "leo-token",
  DAI: "dai",
  PEPE: "pepe",
  ICP: "internet-computer",
  APT: "aptos",
  FET: "fetch-ai",
  ETC: "ethereum-classic",
  XLM: "stellar",
  XMR: "monero",
  KAS: "kaspa",
  OKB: "okb",
  HBAR: "hedera-hashgraph",
  CRO: "crypto-com-chain",
  ATOM: "cosmos",
  FIL: "filecoin",
  ARB: "arbitrum",
  VET: "vechain",
  MNT: "mantle",
  IMX: "immutable-x",
  OP: "optimism",
  INJ: "injective-protocol",
  TAO: "bittensor",
  RENDER: "render-token",
  RNDR: "render-token",
  MATIC: "matic-network",
  POL: "polygon-ecosystem-token",
  HYPE: "hyperliquid",
  BGB: "bitget-token",
  STETH: "staked-ether",
  WBTC: "wrapped-bitcoin",
  WETH: "weth",
  USDE: "ethena-usde",
  FDUSD: "first-digital-usd",
  TUSD: "true-usd",

  // L1 / L2 / Modular / Infra
  TIA: "celestia",
  SEI: "sei-network",
  STX: "blockstack",
  RUNE: "thorchain",
  FTM: "fantom",
  S: "sonic-3",
  ALGO: "algorand",
  STRK: "starknet",
  ZK: "zksync",
  SCR: "scroll",
  MANTA: "manta-network",
  METIS: "metis-token",
  BLAST: "blast",
  MODE: "mode",
  ZETA: "zetachain",
  DYM: "dymension",
  ALT: "altlayer",
  SAGA: "saga-2",
  OMNI: "omni-network",
  BB: "bouncebit",
  BERA: "berachain-bera",
  MOVE: "movement",
  CORE: "coredaoorg",
  FLR: "flare-networks",
  SGB: "songbird",
  KAIA: "kaia",
  KLAY: "klay-token",
  CFX: "conflux-token",
  CKB: "nervos-network",
  FLOW: "flow",
  KAVA: "kava",
  EGLD: "elrond-erd-2",
  XTZ: "tezos",
  EOS: "eos",
  IOTA: "iota",
  XDC: "xdce-crowd-sale",
  THETA: "theta-token",
  TFUEL: "theta-fuel",
  NEO: "neo",
  GAS: "gas",
  QTUM: "qtum",
  ZIL: "zilliqa",
  ONT: "ontology",
  ICX: "icon",
  WAVES: "waves",
  ONE: "harmony",
  CELO: "celo",
  ROSE: "oasis-network",
  MINA: "mina-protocol",
  KSM: "kusama",
  GLMR: "moonbeam",
  MOVR: "moonriver",
  ASTR: "astar",
  QNT: "quant-network",
  CSPR: "casper-network",
  IOTX: "iotex",
  LSK: "lisk",
  SYS: "syscoin",
  SCRT: "secret",
  SKL: "skale",
  CTSI: "cartesi",
  CHR: "chromaway",
  NTRN: "neutron-3",
  OSMO: "osmosis",
  KDA: "kadena",
  FLUX: "zelcash",
  ERG: "ergo",
  ALPH: "alephium",
  RVN: "ravencoin",
  SC: "siacoin",
  ZEN: "zencash",
  ZEC: "zcash",
  DASH: "dash",
  DCR: "decred",
  XEC: "ecash",
  BSV: "bitcoin-cash-sv",
  BTG: "bitcoin-gold",

  // DeFi, Staking, Perps, Oracles, Bridges
  AAVE: "aave",
  MKR: "maker",
  GRT: "the-graph",
  PYTH: "pyth-network",
  JUP: "jupiter-exchange-solana",
  ONDO: "ondo-finance",
  PENDLE: "pendle",
  ENA: "ethena",
  CRV: "curve-dao-token",
  SNX: "havven",
  LDO: "lido-dao",
  DYDX: "dydx-chain",
  BLUR: "blur",
  EIGEN: "eigenlayer",
  ETHFI: "ether-fi",
  REZ: "renzo",
  SSV: "ssv-network",
  RPL: "rocket-pool",
  FXS: "frax-share",
  FRAX: "frax",
  SUSHI: "sushi",
  "1INCH": "1inch",
  COMP: "compound-governance-token",
  YFI: "yearn-finance",
  BAL: "balancer",
  CAKE: "pancakeswap-token",
  JTO: "jito-governance-token",
  RAY: "raydium",
  ORCA: "orca",
  DRIFT: "drift-protocol",
  KMNO: "kamino",
  GMX: "gmx",
  GNS: "gains-network",
  MORPHO: "morpho",
  CVX: "convex-finance",
  RSR: "reserve-rights-token",
  KNC: "kyber-network-crystal",
  BNT: "bancor",
  ZRX: "0x",
  PERP: "perpetual-protocol",
  UMA: "uma",
  BAND: "band-protocol",
  API3: "api3",
  TRB: "tellor",
  SOLV: "solv-protocol",
  USUAL: "usual",
  COW: "cow-protocol",
  SAFE: "safe",
  AERO: "aerodrome-finance",
  VELO: "velodrome-finance",
  ZRO: "layerzero",
  W: "wormhole",
  AXL: "axelar",
  STG: "stargate-finance",
  BICO: "biconomy",
  ACX: "across-protocol",
  CELR: "celer-network",
  SYN: "synapse-2",
  LISTA: "lista",
  BANANA: "banana-gun",
  CETUS: "cetus-protocol",
  DEEP: "deep",

  // AI, DePIN, Compute & Storage
  WLD: "worldcoin-wld",
  AR: "arweave",
  AKT: "akash-network",
  IO: "io",
  ATH: "aethir",
  AIOZ: "aioz-network",
  LPT: "livepeer",
  GLM: "golem",
  RLC: "iexec-rlc",
  OCEAN: "ocean-protocol",
  AGIX: "singularitynet",
  NMR: "numeraire",
  ARKM: "arkham",
  AI16Z: "ai16z",
  VIRTUAL: "virtual-protocol",
  GRASS: "grass",
  HNT: "helium",
  MOBILE: "helium-mobile",
  IOT: "helium-iot",
  DIMO: "dimo",
  JASMY: "jasmycoin",
  STORJ: "storj",
  BTT: "bittorrent",
  PHA: "pha",
  NOS: "nosana",
  ANKR: "ankr",
  HOT: "holotoken",
  VANA: "vana",
  KAITO: "kaito",
  WAL: "walrus-2",

  // Gaming, Metaverse, NFT & Social
  AXS: "axie-infinity",
  SAND: "the-sandbox",
  MANA: "decentraland",
  GALA: "gala",
  ENJ: "enjincoin",
  CHZ: "chiliz",
  APE: "apecoin",
  PIXEL: "pixels",
  PORTAL: "portal-gaming",
  RON: "ronin",
  BEAM: "beam-2",
  PRIME: "echelon-prime",
  ILV: "illuvium",
  MAGIC: "magic",
  YGG: "yield-guild-games",
  SUPER: "superfarm",
  HIGH: "highstreet",
  WAXP: "wax",
  GMT: "stepn",
  AUDIO: "audius",
  MASK: "mask-network",
  ENS: "ethereum-name-service",
  ID: "space-id",
  NOT: "notcoin",
  HMSTR: "hamster-kombat",
  CATI: "catizen",
  DOGS: "dogs-2",
  PENGU: "pudgy-penguins",
  SLP: "smooth-love-potion",

  // Memecoins
  BONK: "bonk",
  WIF: "dogwifcoin",
  FLOKI: "floki",
  BRETT: "based-brett",
  POPCAT: "popcat",
  MEW: "cat-in-a-dogs-world",
  MOG: "mog-coin",
  TURBO: "turbo",
  NEIRO: "neiro-3",
  PNUT: "peanut-the-squirrel",
  GOAT: "goatseus-maximus",
  ACT: "act-i-the-ai-prophecy",
  BOME: "book-of-meme",
  MEME: "memecoin-2",
  SPX: "spx6900",
  FARTCOIN: "fartcoin",
  TRUMP: "official-trump",
  MELANIA: "melania-meme",
  TOSHI: "toshi",
  BABYDOGE: "baby-doge-coin",
  ELON: "dogelon-mars",
  PEOPLE: "constitutiondao",

  // RWA, Exchange, Payments & Ecosystem
  OM: "mantra-dao",
  CFG: "centrifuge",
  MPL: "maple",
  SYRUP: "syrup",
  POLYX: "polymesh",
  TRU: "truefi",
  RIO: "realio-network",
  PAXG: "pax-gold",
  XAUT: "tether-gold",
  GT: "gatechain-token",
  KCS: "kucoin-shares",
  MX: "mx-token",
  HTX: "htx-dao",
  TWT: "trust-wallet-token",
  SFP: "safepal",
  C98: "coin98",
  BAT: "basic-attention-token",
  AMP: "amp-token",
  ACH: "alchemy-pay",
  COTI: "coti",
  PUNDIX: "pundi-x-2",
  ORDI: "ordinals",
  SATS: "1000sats",
  RATS: "rats",
  IP: "story-2",
  PLUME: "plume",
  SONIC: "sonic-svm",
  WCT: "walletconnect-token",
  IOST: "iostoken",
  DENT: "dent",
};

// Inverted map supporting multiple symbols pointing to the same id
const ID_TO_SYMBOLS: Record<string, string[]> = {};
for (const [sym, id] of Object.entries(SYMBOL_TO_ID)) {
  if (!ID_TO_SYMBOLS[id]) {
    ID_TO_SYMBOLS[id] = [];
  }
  ID_TO_SYMBOLS[id].push(sym);
}

function apiBase(): string {
  return process.env.COINGECKO_API_KEY
    ? "https://pro-api.coingecko.com/api/v3"
    : "https://api.coingecko.com/api/v3";
}

function headers(): HeadersInit {
  const h: HeadersInit = { Accept: "application/json" };
  const key = process.env.COINGECKO_API_KEY;
  if (key) h["x-cg-pro-api-key"] = key;
  return h;
}

async function fetchCoinGeckoChunk(
  ids: string[],
  requestedSet: Set<string>
): Promise<Record<string, LivePrice>> {
  if (ids.length === 0) return {};

  const url =
    `${apiBase()}/simple/price` +
    `?ids=${ids.join(",")}` +
    `&vs_currencies=usd` +
    `&include_24hr_change=true`;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const res = await fetch(url, {
        headers: headers(),
        next: { revalidate: 60 },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });

      if (res.status === 429) {
        if (attempt < MAX_RETRIES) {
          const backoffMs = INITIAL_BACKOFF_MS * Math.pow(2, attempt);
          const retryAfterSeconds = parseRetryAfterSeconds(
            res.headers.get("retry-after"),
            { fallbackSeconds: backoffMs / 1000, maxSeconds: 900 }
          );
          const waitMs = Math.max(backoffMs, retryAfterSeconds * 1000);
          if (waitMs > 10_000) {
            console.warn("[coingecko] Retry-After exceeds local wait budget; skipping chunk retry");
            return {};
          }
          console.warn(
            `[coingecko] HTTP 429 rate-limited; retrying chunk in ${waitMs}ms (attempt ${attempt + 1}/${MAX_RETRIES})`
          );
          await delay(waitMs);
          continue;
        }
        console.error("[coingecko] HTTP 429 rate limit exhausted for chunk");
        return {};
      }

      if (!res.ok) {
        console.error("[coingecko] HTTP", res.status, await res.text());
        return {};
      }

      const data = (await res.json()) as Record<
        string,
        { usd?: number; usd_24h_change?: number }
      >;

      const now = new Date().toISOString();
      const out: Record<string, LivePrice> = {};

      for (const [id, row] of Object.entries(data)) {
        const syms = ID_TO_SYMBOLS[id];
        if (!syms || typeof row.usd !== "number" || !Number.isFinite(row.usd) || row.usd <= 0) continue;
        for (const symbol of syms) {
          if (!requestedSet.has(symbol)) continue;
          out[symbol] = {
            symbol,
            price: row.usd,
            change24h:
              typeof row.usd_24h_change === "number" && Number.isFinite(row.usd_24h_change)
                ? row.usd_24h_change
                : null,
            updatedAt: now,
            source: "coingecko",
          };
        }
      }

      return out;
    } catch (err) {
      console.error("[coingecko] fetch failed:", err);
      return {};
    }
  }

  return {};
}

export async function getLivePrices(
  symbols: string[]
): Promise<Record<string, LivePrice>> {
  const unique = Array.from(
    new Set(symbols.map((s) => s.trim().toUpperCase()).filter(Boolean))
  );
  const requestedSet = new Set(unique);
  const ids = Array.from(
    new Set(unique.map((s) => SYMBOL_TO_ID[s]).filter(Boolean) as string[])
  );

  if (ids.length === 0) return {};

  const chunks = chunkArray(ids, CHUNK_SIZE);
  const out: Record<string, LivePrice> = {};

  for (let i = 0; i < chunks.length; i++) {
    if (i > 0) {
      await delay(CHUNK_DELAY_MS);
    }
    const chunkPrices = await fetchCoinGeckoChunk(chunks[i], requestedSet);
    Object.assign(out, chunkPrices);
  }

  return out;
}
