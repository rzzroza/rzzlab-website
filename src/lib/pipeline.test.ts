import assert from "node:assert/strict";
import test from "node:test";
import { runSemiAutoPipeline } from "./pipeline";

test("blocks legacy publication before market-data reads or repository writes", async () => {
  const result = await runSemiAutoPipeline({ publish: true, symbols: ["BTC"] });

  assert.deepEqual(result.candidates, []);
  assert.deepEqual(result.published, []);
  assert.equal(result.dryRun, true);
  assert.match(result.errors.join("\n"), /Publikasi dinonaktifkan/);
});
