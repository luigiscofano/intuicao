import fs from "node:fs";
import { spawnSync } from "node:child_process";
const tests = [
  "corte80-ui.mjs",
  "corte80-progress.mjs",
  "corte80-actual-history.mjs",
  "corte80-ui-preservation.mjs",
  "corte80-preservation.mjs",
  "corte80-independent.mjs",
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
  "corte80-controls-preservation.mjs",
  "arrow-only-controls.test.mjs",
  "original-json-tests.mjs",
  "original-json-resume-tests.mjs",
  "original-json-ui-tests.mjs",
  "restart-original-tests.mjs",
  "middle-confirm-tests.mjs",
];
const results = tests.map((test) => {
  const r = spawnSync(process.execPath, ["tests/" + test], {
    encoding: "utf8",
    timeout: 240000,
    maxBuffer: 2e6,
  });
  const row = {
    test,
    passed: r.status === 0,
    status: r.status,
    output: (r.stdout + r.stderr).slice(-4000),
  };
  console.log(test, row.passed ? "PASS" : "FAIL");
  return row;
});
fs.writeFileSync(
  "tests/corte80-regression.json",
  JSON.stringify({ passed: results.every((r) => r.passed), results }, null, 2),
);
if (results.some((r) => !r.passed)) process.exitCode = 1;
