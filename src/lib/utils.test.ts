import assert from "node:assert/strict";
import test from "node:test";
import { displaySignalSummary } from "./utils";

test("removes legacy heuristic win-rate text from displayed summaries", () => {
  assert.equal(
    displaySignalSummary("Skor konfluensi +0.8, WR est. 84%, kategori sejalan 4/4."),
    "Skor konfluensi +0.8, kategori sejalan 4/4."
  );
});

test("provides a readable fallback for empty summaries", () => {
  assert.equal(displaySignalSummary("  "), "Ringkasan analisis belum tersedia.");
});
