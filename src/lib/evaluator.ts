import type { Factor, FactorKey } from "./types";
import { MANDATORY_FACTORS } from "./types";

export interface ConfluenceResult {
  score: number; // -1.00 to +1.00
  bias: "LONG" | "SHORT" | "NEUTRAL";
  confidence: number; // deterministic alignment score 0-100, not a probability
  heuristicPublishScore: number; // internal filter only; not a calibrated probability
  alignedCategories: number; // 0 to 4
  categoryBreakdown: Record<string, { bullish: number; bearish: number; neutral: number }>;
}

export interface FearAndGreedData {
  value: number;
  classification: string;
  updatedAt: string;
}

const defMap = new Map<FactorKey, string>(
  MANDATORY_FACTORS.map((d) => [d.key, d.category])
);

/**
 * Menghitung skor konfluensi dan indeks alignment heuristik dari faktor.
 * Tidak ada kalibrasi probabilitas atau bukti edge statistik out-of-sample.
 */
export function calculateConfluence(factors: Factor[]): ConfluenceResult {
  if (!factors || factors.length === 0) {
    return {
      score: 0,
      bias: "NEUTRAL",
      confidence: 50,
      heuristicPublishScore: 50,
      alignedCategories: 0,
      categoryBreakdown: {},
    };
  }

  let totalWeightedScore = 0;
  let totalWeight = 0;

  const categoryBreakdown: Record<
    string,
    { bullish: number; bearish: number; neutral: number; score: number }
  > = {};

  for (const f of factors) {
    const cat = f.category || defMap.get(f.key) || "Lainnya";
    if (!categoryBreakdown[cat]) {
      categoryBreakdown[cat] = { bullish: 0, bearish: 0, neutral: 0, score: 0 };
    }

    const directionValue =
      f.bias === "bullish" ? 1 : f.bias === "bearish" ? -1 : 0;

    totalWeightedScore += directionValue * f.weight;
    totalWeight += f.weight;

    if (f.bias === "bullish") categoryBreakdown[cat].bullish += 1;
    else if (f.bias === "bearish") categoryBreakdown[cat].bearish += 1;
    else categoryBreakdown[cat].neutral += 1;

    categoryBreakdown[cat].score += directionValue * f.weight;
  }

  const rawScore = totalWeight > 0 ? totalWeightedScore / totalWeight : 0;
  const score = Math.round(rawScore * 100) / 100;

  const bias: "LONG" | "SHORT" | "NEUTRAL" =
    score >= 0.5 ? "LONG" : score <= -0.5 ? "SHORT" : "NEUTRAL";

  // Hitung berapa kategori yang sejalan dengan arah bias utama
  let alignedCategories = 0;
  for (const cat of Object.values(categoryBreakdown)) {
    if (bias === "LONG" && cat.score > 0) alignedCategories++;
    if (bias === "SHORT" && cat.score < 0) alignedCategories++;
  }

  const absScore = Math.abs(score);

  // Confidence (0 - 100)
  const confidence = Math.min(
    95,
    Math.round(50 + absScore * 40 + alignedCategories * 2)
  );

  // Legacy gate heuristic untuk kandidat publish eksplisit; bukan win rate terukur.
  const heuristicPublishScore = Math.min(
    88,
    Math.round(50 + absScore * 30 + alignedCategories * 2.5)
  );

  return {
    score,
    bias,
    confidence,
    heuristicPublishScore,
    alignedCategories,
    categoryBreakdown,
  };
}

/**
 * Ambil data Fear & Greed Index live dari Alternative.me API (100% free & publik).
 * Cache 1 jam agar hemat network.
 */
export async function getLiveFearAndGreed(): Promise<FearAndGreedData | null> {
  try {
    const res = await fetch("https://api.alternative.me/fng/?limit=1", {
      headers: { Accept: "application/json" },
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(5_000),
    });

    if (!res.ok) return null;

    const json = (await res.json()) as {
      data?: Array<{ value: string; value_classification: string; timestamp: string }>;
    };

    const first = json.data?.[0];
    if (!first) return null;

    const value = Number.parseInt(first.value, 10);
    const timestamp = Number.parseInt(first.timestamp, 10);
    if (!Number.isInteger(value) || value < 0 || value > 100 || !Number.isFinite(timestamp)) {
      return null;
    }

    return {
      value,
      classification: first.value_classification,
      updatedAt: new Date(timestamp * 1000).toISOString(),
    };
  } catch {
    return null;
  }
}
