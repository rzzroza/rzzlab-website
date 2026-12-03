import assert from "node:assert/strict";
import test from "node:test";
import { parseRetryAfterSeconds } from "./retry-after";

test("uses the configured fallback when Retry-After is missing or invalid", () => {
  assert.equal(parseRetryAfterSeconds(null, { fallbackSeconds: 60 }), 60);
  assert.equal(parseRetryAfterSeconds("not-a-date", { fallbackSeconds: 60 }), 60);
});

test("parses delta-seconds and clamps it to configured limits", () => {
  assert.equal(parseRetryAfterSeconds("45", { minSeconds: 30, maxSeconds: 900 }), 45);
  assert.equal(parseRetryAfterSeconds("2", { minSeconds: 30, maxSeconds: 900 }), 30);
  assert.equal(parseRetryAfterSeconds("1200", { minSeconds: 30, maxSeconds: 900 }), 900);
});

test("parses an HTTP-date relative to the supplied clock", () => {
  const now = Date.parse("2026-12-04T00:00:00.000Z");
  assert.equal(
    parseRetryAfterSeconds("Fri, 04 Dec 2026 00:01:05 GMT", { now, minSeconds: 0 }),
    65
  );
});
