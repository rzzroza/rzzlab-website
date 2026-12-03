import type { Factor, Signal } from "./types";
import { isIsoDateTime } from "./iso-date";

export const SIGNALS_FILE_VERSION = 1;

export interface SignalsFile {
  version: number;
  updatedAt: string;
  signals: Signal[];
}

const STATUSES: Signal["status"][] = ["active", "hit_tp", "hit_sl", "expired"];
const DIRECTIONS: Signal["direction"][] = ["LONG", "SHORT"];
const BIASES: Factor["bias"][] = ["bullish", "bearish", "neutral"];

function fail(path: string, message: string): never {
  throw new Error(`Invalid signals file at ${path}: ${message}`);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requiredString(value: unknown, path: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    fail(path, "must be a non-empty string");
  }
  return value;
}

function finiteNumber(value: unknown, path: string, min = 0): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < min) {
    fail(path, `must be a finite number >= ${min}`);
  }
  return value;
}

function optionalNumber(
  value: unknown,
  path: string,
  min: number,
  max: number
): number | undefined {
  if (value === undefined || value === null) return undefined;
  const number = finiteNumber(value, path, min);
  if (number > max) fail(path, `must be <= ${max}`);
  return number;
}

function parseFactor(value: unknown, path: string): Factor {
  if (!isRecord(value)) fail(path, "must be an object");
  const bias = requiredString(value.bias, `${path}.bias`) as Factor["bias"];
  if (!BIASES.includes(bias)) fail(`${path}.bias`, `unknown bias ${bias}`);
  const weight = finiteNumber(value.weight, `${path}.weight`);
  if (weight > 1) fail(`${path}.weight`, "must be <= 1");
  return {
    key: requiredString(value.key, `${path}.key`),
    label: requiredString(value.label, `${path}.label`),
    bias,
    note: requiredString(value.note, `${path}.note`),
    weight,
    ...(typeof value.category === "string" && value.category.trim()
      ? { category: value.category }
      : {}),
  };
}

function parseSignal(value: unknown, path: string): Signal {
  if (!isRecord(value)) fail(path, "must be an object");

  const id = requiredString(value.id, `${path}.id`);
  const symbol = requiredString(value.symbol, `${path}.symbol`).toUpperCase();
  const direction = requiredString(
    value.direction,
    `${path}.direction`
  ) as Signal["direction"];
  if (!DIRECTIONS.includes(direction)) {
    fail(`${path}.direction`, `must be LONG or SHORT`);
  }

  const status = requiredString(value.status, `${path}.status`) as Signal["status"];
  if (!STATUSES.includes(status)) fail(`${path}.status`, `unknown status ${status}`);

  const takeProfitRaw = value.takeProfit;
  if (!Array.isArray(takeProfitRaw)) {
    fail(`${path}.takeProfit`, "must be an array of positive numbers");
  }
  const takeProfit = takeProfitRaw.map((tp, index) =>
    finiteNumber(tp, `${path}.takeProfit[${index}]`)
  );
  if (status === "active" && takeProfit.length === 0) {
    fail(`${path}.takeProfit`, "active signals need at least one take-profit level");
  }

  const entry = finiteNumber(value.entry, `${path}.entry`, Number.MIN_VALUE);
  const stopLoss = finiteNumber(value.stopLoss, `${path}.stopLoss`, Number.MIN_VALUE);
  if (direction === "LONG") {
    if (stopLoss >= entry) fail(`${path}.stopLoss`, "LONG stop loss must be below entry");
    if (takeProfit.some((level) => level <= entry)) {
      fail(`${path}.takeProfit`, "LONG take-profit levels must be above entry");
    }
    if (takeProfit.some((level, index) => index > 0 && level <= takeProfit[index - 1])) {
      fail(`${path}.takeProfit`, "LONG take-profit levels must increase");
    }
  } else {
    if (stopLoss <= entry) fail(`${path}.stopLoss`, "SHORT stop loss must be above entry");
    if (takeProfit.some((level) => level >= entry)) {
      fail(`${path}.takeProfit`, "SHORT take-profit levels must be below entry");
    }
    if (takeProfit.some((level, index) => index > 0 && level >= takeProfit[index - 1])) {
      fail(`${path}.takeProfit`, "SHORT take-profit levels must decrease");
    }
  }

  const createdAt = requiredString(value.createdAt, `${path}.createdAt`);
  if (!isIsoDateTime(createdAt)) {
    fail(`${path}.createdAt`, "must be a valid ISO 8601 date-time with timezone");
  }

  const factorsRaw = value.factors;
  if (!Array.isArray(factorsRaw)) fail(`${path}.factors`, "must be an array");
  const factors = factorsRaw.map((factor, index) =>
    parseFactor(factor, `${path}.factors[${index}]`)
  );
  const factorKeys = new Set<string>();
  for (const factor of factors) {
    if (factorKeys.has(factor.key)) fail(`${path}.factors`, `duplicate factor key ${factor.key}`);
    factorKeys.add(factor.key);
  }

  const updatedAt =
    value.updatedAt === undefined || value.updatedAt === null
      ? undefined
      : requiredString(value.updatedAt, `${path}.updatedAt`);
  if (updatedAt && !isIsoDateTime(updatedAt)) {
    fail(`${path}.updatedAt`, "must be a valid ISO 8601 date-time with timezone");
  }

  const confidence = finiteNumber(value.confidence, `${path}.confidence`, 0);
  if (confidence > 100) fail(`${path}.confidence`, "must be <= 100");

  return {
    id,
    symbol,
    name: requiredString(value.name, `${path}.name`),
    direction,
    entry,
    stopLoss,
    takeProfit,
    riskReward: finiteNumber(value.riskReward, `${path}.riskReward`, Number.MIN_VALUE),
    confidence: Math.round(confidence),
    winRate: optionalNumber(value.winRate, `${path}.winRate`, 0, 100),
    timeframe: requiredString(value.timeframe, `${path}.timeframe`),
    status,
    createdAt,
    factors,
    summary: typeof value.summary === "string" ? value.summary : "",
    updatedAt,
  };
}

export function parseSignalsFile(value: unknown): SignalsFile {
  if (!isRecord(value)) fail("$", "root must be an object");
  if (value.version !== SIGNALS_FILE_VERSION) {
    fail("$.version", `unsupported version ${String(value.version)}`);
  }
  const updatedAt = requiredString(value.updatedAt, "$.updatedAt");
  if (!isIsoDateTime(updatedAt)) {
    fail("$.updatedAt", "must be a valid ISO 8601 date-time with timezone");
  }
  if (!Array.isArray(value.signals)) fail("$.signals", "must be an array");

  const signals = value.signals.map((signal, index) =>
    parseSignal(signal, `$.signals[${index}]`)
  );

  const ids = new Set<string>();
  for (const signal of signals) {
    if (ids.has(signal.id)) fail("$.signals", `duplicate signal id ${signal.id}`);
    ids.add(signal.id);
  }

  return { version: SIGNALS_FILE_VERSION, updatedAt, signals };
}

export function serializeSignalsFile(
  signals: Signal[],
  updatedAt = new Date().toISOString()
): SignalsFile {
  const file: SignalsFile = {
    version: SIGNALS_FILE_VERSION,
    updatedAt,
    signals,
  };
  // Validate before writing so a bad job cannot corrupt the public data repo.
  return parseSignalsFile(file);
}

export function signalsJson(file: SignalsFile): string {
  return `${JSON.stringify(file, null, 2)}\n`;
}
