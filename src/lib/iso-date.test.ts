import assert from "node:assert/strict";
import test from "node:test";
import { isIsoDateTime } from "./iso-date";

test("accepts ISO date-times with UTC or an explicit offset", () => {
  assert.equal(isIsoDateTime("2026-12-04T01:30:00.123Z"), true);
  assert.equal(isIsoDateTime("2026-12-04T09:30:00+08:00"), true);
});

test("rejects loose Date.parse inputs and impossible calendar dates", () => {
  assert.equal(isIsoDateTime("1"), false);
  assert.equal(isIsoDateTime("2026-12-04"), false);
  assert.equal(isIsoDateTime("2026-02-30T12:00:00Z"), false);
  assert.equal(isIsoDateTime("2026-12-04T25:00:00Z"), false);
  assert.equal(isIsoDateTime("2026-12-04T12:00:00"), false);
});
