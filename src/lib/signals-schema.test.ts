import assert from "node:assert/strict";
import test from "node:test";
import { parseSignalsFile } from "./signals-schema";

const baseSignal = {
  id: "btc-2026-12-04",
  symbol: "BTC",
  name: "Bitcoin",
  direction: "LONG",
  entry: 100,
  stopLoss: 97.5,
  takeProfit: [106.25, 110],
  riskReward: 2.5,
  confidence: 70,
  winRate: 68,
  timeframe: "4H",
  status: "active",
  createdAt: "2026-12-04T00:00:00.000Z",
  updatedAt: "2026-12-04T00:00:00.000Z",
  factors: [
    {
      key: "momentum",
      label: "Momentum",
      bias: "bullish",
      note: "Fixture",
      weight: 1,
    },
  ],
  summary: "Fixture",
};

function validFile(signal: Record<string, unknown> = baseSignal) {
  return {
    version: 1,
    updatedAt: "2026-12-04T00:00:00.000Z",
    signals: [signal],
  };
}

test("accepts a valid signal snapshot", () => {
  const parsed = parseSignalsFile(validFile());
  assert.equal(parsed.signals.length, 1);
  assert.equal(parsed.signals[0].symbol, "BTC");
});

test("rejects unsupported versions and invalid snapshot timestamps", () => {
  assert.throws(
    () => parseSignalsFile({ ...validFile(), version: 2 }),
    /unsupported version/
  );
  assert.throws(
    () => parseSignalsFile({ ...validFile(), updatedAt: "not-a-date" }),
    /must be a valid ISO 8601 date-time/
  );
  assert.throws(
    () => parseSignalsFile({ ...validFile(), updatedAt: "2026-02-30T12:00:00Z" }),
    /must be a valid ISO 8601 date-time/
  );
  assert.throws(
    () => parseSignalsFile({ ...validFile(), updatedAt: "1" }),
    /must be a valid ISO 8601 date-time/
  );
});

test("rejects confidence outside the 0–100 range", () => {
  assert.throws(
    () => parseSignalsFile(validFile({ ...baseSignal, confidence: 101 })),
    /confidence.*<= 100/
  );
});

test("rejects LONG levels that are ordered against the trade direction", () => {
  assert.throws(
    () => parseSignalsFile(validFile({ ...baseSignal, stopLoss: 101 })),
    /LONG stop loss must be below entry/
  );
  assert.throws(
    () => parseSignalsFile(validFile({ ...baseSignal, takeProfit: [99] })),
    /LONG take-profit levels must be above entry/
  );
});

test("rejects duplicate factor keys", () => {
  const duplicatedFactors = [
    ...baseSignal.factors,
    { ...baseSignal.factors[0], note: "Duplicate" },
  ];
  assert.throws(
    () => parseSignalsFile(validFile({ ...baseSignal, factors: duplicatedFactors })),
    /duplicate factor key momentum/
  );
});
