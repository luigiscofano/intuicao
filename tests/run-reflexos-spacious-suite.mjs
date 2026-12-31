import fs from "node:fs";
import { spawnSync } from "node:child_process";
const names = [
  "prumo80-progress-tests.mjs",
  "prumo80-solver-tests.mjs",
  "elo80-progress-tests.mjs",
  "pacto80-progress-tests.mjs",
  "pacto80-budget-and-identities.mjs",
  "sintonia80-migration.mjs",
  "repasse80-progress.test.mjs",
  "orbita80-contract.test.mjs",
  "orbita80-ui-migration.test.mjs",
  "light-v4-integration-progress.mjs",
  "light80-integration-ui.mjs",
  "light80-campaign-ui.mjs",
  "light-spacious-preservation.mjs",
  "light-spacious-history.mjs",
  "reflexos-spacious-independent-compare.mjs",
];
const results = [];
for (const test of names) {
  let r = spawnSync(process.execPath, ["tests/" + test], { encoding: "utf8", maxBuffer: 20e6 });
  results.push({ test, passed: r.status === 0, status: r.status, output: r.stdout + r.stderr });
  console.log(r.status === 0 ? "PASS" : "FAIL", test);
}
fs.writeFileSync(
  "tests/reflexos-spacious-suite.json",
  JSON.stringify({ passed: results.every((r) => r.passed), results }, null, 2),
);
if (results.some((r) => !r.passed)) process.exitCode = 1;
