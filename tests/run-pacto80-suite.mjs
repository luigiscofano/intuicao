import fs from "node:fs";
import { spawnSync } from "node:child_process";
const tests = [
  "pacto80-budget-and-identities.mjs",
  "pacto80-progress-tests.mjs",
  "pacto80-preservation-tests.mjs",
  "pacto80-independent-tests.mjs",
  "pacto80-independent-trace-tests.mjs",
  "pacto80-independent-editorial.mjs",
  "pacto80-ui-tests.mjs",
  "pacto80-ui-feedback-tests.mjs",
  "pacto80-direct-hints-tests.mjs",
  "pacto80-legacy-rule-regression.mjs",
  "pacto-check-tests.mjs",
  "direct-actions-tests.mjs",
  "direct-input-independent-tests.mjs",
  "restart-collection-tests.mjs",
  "focused-game-controls.test.mjs",
  "nonstop-visible-ui.test.mjs",
  "elo80-progress-tests.mjs",
  "prumo80-progress-tests.mjs",
  "elo-rules-tests.mjs",
  "prumo80-solver-tests.mjs",
];
const results = [];
for (const name of tests) {
  const start = Date.now(),
    r = spawnSync(process.execPath, ["tests/" + name], { encoding: "utf8", maxBuffer: 15e6 });
  results.push({
    test: name,
    passed: r.status === 0,
    status: r.status,
    durationMs: Date.now() - start,
    output: r.stdout + r.stderr,
  });
  console.log((r.status === 0 ? "PASS " : "FAIL ") + name);
}
fs.writeFileSync(
  "tests/pacto80-suite-results.json",
  JSON.stringify({ passed: results.every((x) => x.passed), tests: results }, null, 2),
);
if (results.some((x) => !x.passed)) process.exitCode = 1;
