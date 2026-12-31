import fs from "node:fs";
import assert from "node:assert/strict";
import { PRUMO_CAMPAIGN as L } from "../dist/prumo-campaign.mjs";
import { PRUMO_CAMPAIGN_ANSWERS as A } from "../dist/prumo-campaign-answers.mjs";
import { neighbors, supportCells, geometryLocalAnalysis } from "../dist/geometry-games.mjs";
const W = JSON.parse(fs.readFileSync("tests/prumo80-build-editorial-witnesses.json"));
for (const [i, w] of [
  [5, W.basic6],
  [6, W.basic7],
  [76, W.sage77],
  [77, W.sage78.combined],
  [78, W.sage79.chain],
])
  assert.deepEqual(
    L[i].designEvidence.teachingWitness,
    w,
    "Published teaching witness matches replayed evidence",
  );
function shape(l, s, cells) {
  const p = l.supports[s],
    set = new Set(cells),
    q = [cells[0]],
    seen = new Set(q);
  for (const c of q)
    for (const d of neighbors(c, l.rows, l.cols))
      if (set.has(d) && !seen.has(d)) {
        seen.add(d);
        q.push(d);
      }
  return {
    connected: seen.size === cells.length,
    x: cells.reduce((v, c) => v + 2 * (c % l.cols) - p.x2, 0),
    y: cells.reduce((v, c) => v + 2 * Math.floor(c / l.cols) - p.y2, 0),
  };
}
assert.deepEqual(shape(L[5], W.basic6.support, W.basic6.cells), { connected: false, x: 0, y: 0 });
const b = shape(L[6], W.basic7.support, W.basic7.cells);
assert.equal(b.connected, true);
assert.ok(b.x || b.y);
const l = L[76],
  w = W.sage77;
assert.deepEqual(shape(l, w.supportA, w.cellsA), { connected: true, x: 0, y: 0 });
assert.deepEqual(shape(l, w.supportB, w.cellsB), { connected: true, x: 0, y: 0 });
assert.ok(w.cellsA.includes(w.sharedCorridorCell) && w.cellsB.includes(w.sharedCorridorCell));
assert.equal(
  shape(
    l,
    w.supportB,
    w.cellsB.filter((c) => c !== w.sharedCorridorCell),
  ).connected,
  false,
);
for (const [support, cells] of [
  [w.supportA, w.cellsA],
  [w.supportB, w.cellsB],
])
  for (const [s, p] of l.supports.entries())
    for (const c of supportCells(l, p)) assert.equal(cells.includes(c), s === support);
for (const [index, part] of [
  [77, W.sage78.combined],
  [78, W.sage79.chain],
]) {
  const level = L[index];
  for (const [c, v] of part.state.assignments.entries())
    if (v >= 0) assert.equal(v, A[level.id][c], "prefix certified");
  const local = geometryLocalAnalysis(level, part.state);
  for (const step of part.witness.steps) {
    const cell = step.cell ?? step.index,
      s = step.excludedSupport ?? step.value,
      rule = step.rule ?? step.technique;
    assert.ok(
      local.eliminations.some((e) => e.index === cell && e.value === s && e.technique === rule),
    );
  }
}
assert.equal(W.sage78.combined.witness.sameCell, true);
const chain = W.sage79.chain.witness;
assert.ok(new Set(chain.chain).size >= 3);
for (const step of chain.steps) {
  const p = L[78].supports[step.excludedSupport],
    c = step.dependsOnCell,
    axis = step.premises.axis,
    d = axis === "x" ? 2 * (c % 10) - p.x2 : 2 * Math.floor(c / 10) - p.y2,
    min = step.premises.minimum,
    max = step.premises.maximum;
  assert.ok(min > 0 || max < 0);
  assert.ok(
    min - Math.max(d, 0) <= 0 && max - Math.min(d, 0) >= 0,
    "relax required parent removes this bound exclusion",
  );
}
const apprentice = L[15].designEvidence.teachingWitness;
assert.equal(apprentice.kind, "asymmetric-distance-compensation");
assert.deepEqual(shape(L[15], apprentice.support, apprentice.cells), {
  connected: true,
  x: 0,
  y: 0,
});
for (const t of apprentice.contributions) {
  const anchor = L[15].supports[apprentice.support];
  assert.equal(t.x, 2 * (t.cell % L[15].cols) - anchor.x2);
  assert.equal(t.y, 2 * Math.floor(t.cell / L[15].cols) - anchor.y2);
}
assert.equal(apprentice.contributions.filter((t) => t.x < 0).length, 3);
assert.equal(apprentice.contributions.filter((t) => t.x > 0).length, 2);
assert.equal(L[14].designEvidence.teachingWitness.cells, 16);
console.log(
  JSON.stringify({
    passed: true,
    basicCounterexamples: 2,
    sharedCorridor: true,
    combinedSameCell: true,
    causalBoundChain: chain.chain,
    scope: "Exact witness replay; no human-difficulty or global route-necessity claim",
  }),
);
