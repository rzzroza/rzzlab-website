import { runSemiAutoPipeline } from "../src/lib/pipeline";

async function main() {
  const publish =
    process.argv.includes("--publish") || process.env.PUBLISH === "1";
  const result = await runSemiAutoPipeline({ publish });
  console.log(JSON.stringify(result, null, 2));
  if (result.errors.length > 0) process.exitCode = 1;
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
