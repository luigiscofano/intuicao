import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";
import { PRUMO_CAMPAIGN as levels } from "../dist/prumo-campaign.mjs";
import { PRUMO_CAMPAIGN_ANSWERS as answers } from "../dist/prumo-campaign-answers.mjs";
import { validateGeometry, supportCells } from "../dist/geometry-games.mjs";
const raw = fs.readFileSync(new URL("../dist/geometry-levels.mjs", import.meta.url), "utf8");
const legacy = JSON.parse(raw.split("export const GEOMETRY_LEVELS = ")[1].split(";\n")[0]).prumo;
const independent = JSON.parse(
  fs.readFileSync(new URL("prumo80-independent-validation.json", import.meta.url)),
);
const sort = (v) =>
  Array.isArray(v)
    ? v.map(sort)
    : v && typeof v === "object"
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((k) => [k, sort(v[k])]),
        )
      : v;
assert.equal(levels.length, 80);
assert.deepEqual(
  [1, 2, 3, 4, 5, 6].map((s) => levels.filter((l) => l.stage === s).length),
  [15, 15, 15, 15, 15, 5],
);
assert.equal(new Set(levels.map((l) => l.id)).size, 80);
for (const [i, l] of levels.entries()) {
  const a = answers[l.id];
  assert.equal(l.campaignNumber, i + 1);
  assert(validateGeometry(l, a).complete, l.id);
  assert.equal(a.length, l.rows * l.cols);
  assert(l.supports.length <= 26);
  for (let s = 0; s < l.supports.length; s++)
    assert(supportCells(l, l.supports[s]).every((c) => a[c] === s));
  const hash = crypto
    .createHash("sha256")
    .update(JSON.stringify(sort({ rows: l.rows, cols: l.cols, supports: l.supports })))
    .digest("hex");
  const audit = independent.find((x) => x.id === l.id);
  assert.equal(hash, audit.definitionSha256, l.id);
  assert.notEqual(audit.uniqueness.status, "multiple");
  assert.equal(l.uniqueness.status, audit.uniqueness.status);
  if (l.origin.preservedStableId) {
    const old = legacy.find((x) => x.id === l.id);
    assert(old);
    assert.deepEqual(l.supports, old.supports);
    assert.equal(l.rows, old.rows);
    assert.equal(l.cols, old.cols);
    assert.equal(l.version, old.version);
  } else assert.equal(l.version, 3);
  if (i > 1)
    assert(
      !(l.templateKey === levels[i - 1].templateKey && l.templateKey === levels[i - 2].templateKey),
    );
  assert(l.logicIdea && l.reasoningTrace.summary.length);
  if (i < 75 && !["global-coverage", "asymmetric-compensation"].includes(l.deductionCore))
    assert(l.profile.localTechniquesObserved.some((t) => t.id === l.deductionCore));
}
assert(levels.slice(0, 3).every((l) => l.supports.every((p) => p.x2 % 2 === 0 && p.y2 % 2 === 0)));
assert(levels.slice(3, 15).some((l) => l.supports.some((p) => p.x2 % 2 || p.y2 % 2)));
assert(levels.slice(15, 30).some((l) => l.profile.topology.asymmetricPieces));
assert(levels.slice(75).some((l) => l.rows === 10 && l.cols === 10));
assert(levels.slice(75).some((l) => l.rows <= 6 && l.cols <= 6));
assert.equal(levels.filter((l) => l.rows === 10 && l.cols === 10).length, 4);
for (const n of [6, 7, 77, 78, 79]) assert(levels[n - 1].designEvidence.teachingWitness);
assert.equal(levels[78].designEvidence.teachingWitness.witness.distinctSupports, 3);
assert(levels[78].designEvidence.teachingWitness.witness.steps.every((s) => s.dependencyCheck));
console.log(
  JSON.stringify({
    passed: true,
    levels: 80,
    stableIDs: levels.filter((l) => l.origin.preservedStableId).length,
    recomposed: levels.filter((l) => !l.origin.preservedStableId).length,
    exactPartitions: 80,
    large10x10: 4,
    uniqueMILPEvidence: levels.filter((l) => l.uniqueness.status === "unique").length,
    inconclusive: levels.filter((l) => l.uniqueness.status === "inconclusive").length,
  }),
);
