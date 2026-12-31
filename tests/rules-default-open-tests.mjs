import { restoreEloExplanationsFile } from "./elo-explanations-history.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { restoreRulesDefaultOpenFile } from "./rules-default-open-history.mjs";
const m = JSON.parse(
    fs.readFileSync(new URL("./rules-default-open-authorized-change.json", import.meta.url)),
  ),
  sha = (x) => crypto.createHash("sha256").update(x).digest("hex");
assert.deepEqual(Object.keys(m.files).sort(), ["app.mjs", "collection-ui.mjs"]);
for (const [name, c] of Object.entries(m.files)) {
  const text = restoreEloExplanationsFile(
      name,
      fs.readFileSync(new URL("../dist/" + name, import.meta.url), "utf8"),
    ),
    old = execFileSync("git", ["show", m.baseCommit + ":dist/" + name], { encoding: "utf8" });
  assert.equal(sha(text), c.afterSha256);
  assert.equal(sha(old), c.beforeSha256);
  assert.equal(restoreRulesDefaultOpenFile(name, text), old);
  assert.equal(restoreRulesDefaultOpenFile(name, old), old);
  assert.equal(restoreRulesDefaultOpenFile(name, text + " "), text + " ");
  assert.equal(c.blocks.length, 1);
  let rebuilt = old;
  for (const b of c.blocks) rebuilt = rebuilt.replace(b.before, b.after);
  assert.equal(rebuilt, text);
}
const context = fs.readFileSync(new URL("../dist/rules-context.mjs", import.meta.url), "utf8");
assert.equal(
  context,
  execFileSync("git", ["show", m.baseCommit + ":dist/rules-context.mjs"], { encoding: "utf8" }),
  "Novelty detection and instructional context are byte-identical",
);
console.log(
  "PASS two exact entry-default changes; six-game rules open policy, immutable novelty text and byte-exact rollback. Runtime campaign/custom/Endless/reset/close checks are in rules-toolbar, rules-sidebar, hints-rules-ui and both JSON UI suites.",
);
