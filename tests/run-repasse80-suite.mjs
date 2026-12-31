import fs from "node:fs";
import { spawnSync } from "node:child_process";
const cases = [
  ["tests/repasse80-build.mjs"],
  ["tests/repasse80-independent.mjs"],
  ["tests/repasse80-ui.mjs"],
  ["--test", "tests/repasse80-progress.test.mjs"],
  [
    "--test",
    "tests/repasse-engine.test.mjs",
    "tests/repasse-service.test.mjs",
    "tests/repasse-ui-state.test.mjs",
  ],
  ["tests/repasse80-preservation.mjs"],
  ["tests/elo80-progress-tests.mjs"],
  ["tests/prumo80-progress-tests.mjs"],
  ["tests/pacto80-progress-tests.mjs"],
  ["tests/sintonia80-migration.mjs"],
  ["tests/nonstop-visible-ui.test.mjs"],
];
const results = [];
for (const args of cases) {
  const start = Date.now(),
    r = spawnSync(process.execPath, args, { encoding: "utf8", maxBuffer: 30e6 });
  results.push({
    command: ["node", ...args],
    passed: r.status === 0,
    exitCode: r.status,
    durationMs: Date.now() - start,
    output: r.stdout + r.stderr,
  });
  console.log(`${r.status === 0 ? "PASS" : "FAIL"} ${args.join(" ")}`);
}
fs.writeFileSync(
  "tests/repasse80-suite-results.json",
  JSON.stringify({ passed: results.every((x) => x.passed), results }, null, 2),
);
if (results.some((x) => !x.passed)) process.exitCode = 1;
