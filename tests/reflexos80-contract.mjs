import assert from "node:assert/strict";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { lightLevels } from "../dist/light-levels.mjs";
import { traceLightWorld } from "../dist/light-world.mjs";
import { applyAngles } from "./reflexos80-independent.mjs";
const records = JSON.parse(fs.readFileSync("dist/development/reflexos80/records.json")),
  audit = JSON.parse(fs.readFileSync("tests/reflexos80-independent-validation.json"));
assert.equal(records.length, 80);
assert.equal(lightLevels.length, 80);
assert.equal(new Set(lightLevels.map((l) => l.id)).size, 80);
assert.deepEqual(
  records.map((r) => r.level),
  lightLevels,
);
const bands = ["basic", "apprentice", "intermediate", "advanced", "master", "sage"];
assert.deepEqual(
  bands.map((b) => lightLevels.filter((l) => l.campaignBand === b).length),
  [15, 15, 15, 15, 15, 5],
);
let caseTests = 0;
for (let i = 0; i < 80; i++) {
  const l = lightLevels[i],
    r = records[i];
  assert.equal(l.number, i + 1);
  assert.equal(l.campaignNumber, i + 1);
  assert.notEqual(traceLightWorld(l).status, "target");
  assert.equal(traceLightWorld(applyAngles(l)).status, "target");
  for (const c of r.cases) {
    const s = applyAngles(l, c.angles);
    if (c.sourceIndices) s.sources = c.sourceIndices.map((k) => s.sources[k]);
    assert.equal(traceLightWorld(s).status, c.expectedStatus);
    caseTests++;
  }
}
assert.ok(audit.passed);
assert.equal(audit.summary.exceptions20to30.length, 0);
assert.equal(audit.summary.perturbationFailures, 0);
assert.ok(audit.summary.conflictCount >= 55);
assert.ok(audit.summary.wallFreeConflictCount >= 30);
const quotas = bands.map(
  (b) =>
    audit.levels.filter((a, i) => lightLevels[i].campaignBand === b && a.witnesses.length).length,
);
quotas.forEach((q, i) => assert.ok(q >= [4, 10, 12, 12, 12, 5][i]));
const before = JSON.parse(fs.readFileSync("dist/development/reflexos80/previous-500.json"));
const geometric = (l) => ({
  sources: l.sources,
  targets: l.targets,
  objects: l.objects,
  portals: l.portals,
  solution: l.solution,
});
let preserved = 0;
for (const r of records) {
  if (!r.origin.previousId) continue;
  const old = before.find((l) => l.id === r.origin.previousId);
  assert.ok(old);
  if (!r.origin.recomposed) {
    assert.equal(r.level.id, old.id);
    assert.deepEqual(geometric(r.level), geometric(old));
    preserved++;
  } else {
    assert.notEqual(r.level.id, old.id);
    for (const k of ["objects", "targets", "portals"]) {
      assert.equal(r.level[k].length, old[k].length);
      r.level[k].forEach((o, i) => {
        for (const field of ["length", "width", "radius", "type", "colors"])
          assert.deepEqual(o[field], old[k][i][field]);
      });
    }
  }
}
const baseline = "58c52648c5c5ebff46a742de6ebb55c99d758349";
const tracked = execFileSync("git", ["ls-tree", "-r", "--name-only", baseline, "dist"], {
  encoding: "utf8",
})
  .trim()
  .split("\n");
for (const path of tracked) {
  if (["dist/app.mjs", "dist/light-levels.mjs"].includes(path)) continue;
  assert.deepEqual(
    fs.readFileSync(path),
    execFileSync("git", ["show", baseline + ":" + path], { maxBuffer: 50e6 }),
    path + " unchanged",
  );
}
console.log(
  JSON.stringify({
    passed: true,
    levels: 80,
    cases: caseTests,
    quotas,
    wallFree: audit.summary.wallFreeConflictCount,
    shared: audit.summary.sharedMirrorCount,
    retainedIdentities: preserved,
    newIdentities: 80 - preserved,
    unchangedDistFiles: tracked.length - 2,
  }),
);
