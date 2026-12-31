import { spawnSync } from "node:child_process";
import fs from "node:fs";
const tests = [
  "prumo80-build.test.mjs",
  "prumo80-preservation-tests.mjs",
  "prumo80-progress-tests.mjs",
  "prumo80-campaign-ui-tests.mjs",
  "prumo80-migration-ui-tests.mjs",
  "prumo80-interactions-tests.mjs",
  "prumo80-certificate-tests.mjs",
  "prumo80-audit-consistency.mjs",
  "prumo80-editorial-review.mjs",
  "prumo80-editorial-witness-tests.mjs",
  "prumo80-solver-tests.mjs",
  "elo-rules-tests.mjs",
  "elo-v3-independent-tests.mjs",
  "restart-collection-tests.mjs",
  "middle-confirm-tests.mjs",
  "manual-check-tests.mjs",
  "json-import-ui-tests.mjs",
  "nonstop-visible-ui.test.mjs",
  "focused-game-controls.test.mjs",
  "direct-actions-tests.mjs",
  "direct-input-independent-tests.mjs",
];
const results = [];
for (const file of tests) {
  const start = Date.now(),
    r = spawnSync(process.execPath, ["tests/" + file], { encoding: "utf8", maxBuffer: 10e6 });
  results.push({
    test: file,
    passed: r.status === 0,
    exitCode: r.status,
    elapsedMs: Date.now() - start,
    stdout: r.stdout,
    stderr: r.stderr,
  });
  console.log(file, r.status === 0 ? "PASS" : "FAIL");
}
const passed = results.every((r) => r.passed);
fs.writeFileSync(
  "tests/prumo80-suite-results.json",
  JSON.stringify({ passed, results }, null, 2) + "\n",
);
if (!passed) process.exitCode = 1;
