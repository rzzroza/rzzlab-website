export type Direction = "LONG" | "SHORT";

export type FactorKey =
  // 20 Faktor Wajib (Kerangka Sinyal rzzLAB)
  | "supply_demand"
  | "max_supply_btc"
  | "btc_halving"
  | "mining_hashrate"
  | "tokenomics_burn"
  | "network_upgrade"
  | "fed_rates"
  | "inflation_dxy"
  | "regulation_gov"
  | "geopolitics_banking"
  | "etf_institutional"
  | "corp_adoption"
  | "whale_exchange_flows"
  | "stablecoin_supply"
  | "exchange_listing"
  | "liquidations_oi"
  | "funding_rate"
  | "sentiment_fng"
  | "hack_exploit_risk"
  | "ecosystem_tvl_users"
  // General / Konfirmasi tambahan
  | "technical"
  | "orderflow"
  | "onchain"
  | "liquidity"
  | "macro"
  | "squeeze"
  | "btcd"
  | "fundamental"
  | (string & {});

export interface Factor {
  key: FactorKey;
  label: string;
  bias: "bullish" | "bearish" | "neutral";
  note: string;
  weight: number; // 0-1
  category?: string;
}

export interface Signal {
  id: string;
  symbol: string;
  name: string;
  direction: Direction;
  entry: number;
  stopLoss: number;
  takeProfit: number[];
  riskReward: number;
  confidence: number; // 0-100
  /** Field legacy untuk membaca feed lama; bukan probabilitas terkalibrasi. */
  winRate?: number;
  timeframe: string;
  status: "active" | "hit_tp" | "hit_sl" | "expired";
  createdAt: string;
  updatedAt?: string;
  factors: Factor[];
  summary: string;
}

export interface LivePrice {
  symbol: string;
  price: number;
  change24h: number | null;
  updatedAt: string;
  /** Where the quote came from */
  source?: "binance" | "coingecko";
}

export interface FactorDefinition {
  num: number;
  key: FactorKey;
  label: string;
  desc: string;
  category: "On-Chain & Suplai" | "Makro & Regulasi" | "Institusi & Likuiditas" | "Derivatif, Psikologi & Ekosistem";
}

export const FACTOR_CATEGORIES = [
  "On-Chain & Suplai",
  "Makro & Regulasi",
  "Institusi & Likuiditas",
  "Derivatif, Psikologi & Ekosistem",
] as const;

export const MANDATORY_FACTORS: FactorDefinition[] = [
  // 1. On-Chain & Suplai
  {
    num: 1,
    key: "supply_demand",
    label: "Supply & Demand",
    desc: "Penawaran vs permintaan di pasar",
    category: "On-Chain & Suplai",
  },
  {
    num: 2,
    key: "max_supply_btc",
    label: "Max supply Bitcoin",
    desc: "Batas 21 juta koin",
    category: "On-Chain & Suplai",
  },
  {
    num: 3,
    key: "btc_halving",
    label: "Bitcoin halving",
    desc: "Pemotongan block reward tiap ~4 tahun",
    category: "On-Chain & Suplai",
  },
  {
    num: 4,
    key: "mining_hashrate",
    label: "Biaya mining & hash rate",
    desc: "Biaya produksi + keamanan jaringan",
    category: "On-Chain & Suplai",
  },
  {
    num: 5,
    key: "tokenomics_burn",
    label: "Token burn, vesting & tokenomics",
    desc: "Mekanisme suplai aset non-BTC",
    category: "On-Chain & Suplai",
  },
  {
    num: 6,
    key: "network_upgrade",
    label: "Upgrade jaringan & hard fork",
    desc: "Perubahan protokol yang memengaruhi nilai",
    category: "On-Chain & Suplai",
  },

  // 2. Makro & Regulasi
  {
    num: 7,
    key: "fed_rates",
    label: "Suku bunga bank sentral (The Fed)",
    desc: "Kebijakan moneter global",
    category: "Makro & Regulasi",
  },
  {
    num: 8,
    key: "inflation_dxy",
    label: "Inflasi & kekuatan USD (DXY)",
    desc: "Daya beli & tekanan risk assets",
    category: "Makro & Regulasi",
  },
  {
    num: 9,
    key: "regulation_gov",
    label: "Regulasi, pajak & kebijakan pemerintah",
    desc: "Kepatuhan & akses pasar",
    category: "Makro & Regulasi",
  },
  {
    num: 10,
    key: "geopolitics_banking",
    label: "Geopolitik & krisis perbankan",
    desc: "Shock likuiditas & safe-haven flows",
    category: "Makro & Regulasi",
  },

  // 3. Institusi & Likuiditas
  {
    num: 11,
    key: "etf_institutional",
    label: "Net inflow/outflow Spot ETF & institusi",
    desc: "Arus dana terstruktur",
    category: "Institusi & Likuiditas",
  },
  {
    num: 12,
    key: "corp_adoption",
    label: "Adopsi korporasi & negara",
    desc: "Treasury, legal tender, partnership",
    category: "Institusi & Likuiditas",
  },
  {
    num: 13,
    key: "whale_exchange_flows",
    label: "Aktivitas whale & exchange inflow/outflow",
    desc: "Distribusi & tekanan jual/beli besar",
    category: "Institusi & Likuiditas",
  },
  {
    num: 14,
    key: "stablecoin_supply",
    label: "Minting & suplai stablecoin (USDT, USDC)",
    desc: "Proxy likuiditas on-ramp",
    category: "Institusi & Likuiditas",
  },
  {
    num: 15,
    key: "exchange_listing",
    label: "Listing di bursa utama",
    desc: "Akses retail & volume baru",
    category: "Institusi & Likuiditas",
  },

  // 4. Derivatif, Psikologi & Ekosistem
  {
    num: 16,
    key: "liquidations_oi",
    label: "Likuidasi leverage & open interest",
    desc: "Crowding & cascade risk",
    category: "Derivatif, Psikologi & Ekosistem",
  },
  {
    num: 17,
    key: "funding_rate",
    label: "Funding rate pasar futures",
    desc: "Bias long/short spekulatif",
    category: "Derivatif, Psikologi & Ekosistem",
  },
  {
    num: 18,
    key: "sentiment_fng",
    label: "Sentimen media, FOMO & FUD (Fear & Greed Index)",
    desc: "Ekstrem psikologi",
    category: "Derivatif, Psikologi & Ekosistem",
  },
  {
    num: 19,
    key: "hack_exploit_risk",
    label: "Hack, eksploitasi & kegagalan protokol",
    desc: "Risk event & contagion",
    category: "Derivatif, Psikologi & Ekosistem",
  },
  {
    num: 20,
    key: "ecosystem_tvl_users",
    label: "Adopsi ekosistem, pengguna aktif & TVL",
    desc: "Fundamental utility on-chain",
    category: "Derivatif, Psikologi & Ekosistem",
  },
];
