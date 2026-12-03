import assert from "node:assert/strict";
import test from "node:test";
import { calculateConfluence } from "./evaluator";
import type { Factor } from "./types";

const alignedBullishFactors: Factor[] = ["A", "B", "C", "D"].map((category) => ({
  key: `test_${category}`,
  label: `Test ${category}`,
  bias: "bullish",
  note: "Fixture",
  weight: 1,
  category,
}));

test("returns a deterministic heuristic gate score, not an estimated win rate", () => {
  const result = calculateConfluence(alignedBullishFactors);

  assert.equal(result.score, 1);
  assert.equal(result.bias, "LONG");
  assert.equal(result.alignedCategories, 4);
  assert.equal(result.confidence, 95);
  assert.equal(result.heuristicPublishScore, 88);
  assert.equal("estimatedWinRate" in result, false);
});

test("uses neutral defaults when no factors are available", () => {
  const result = calculateConfluence([]);

  assert.equal(result.bias, "NEUTRAL");
  assert.equal(result.confidence, 50);
  assert.equal(result.heuristicPublishScore, 50);
});
