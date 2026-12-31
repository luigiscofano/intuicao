import assert from "node:assert/strict";
import fs from "node:fs";
const levels = JSON.parse(fs.readFileSync("tests/pacto80-reasoning-certificates.json"));
const near = (i) =>
  [i % 8 ? i - 1 : -1, i % 8 < 7 ? i + 1 : -1, i >= 8 ? i - 8 : -1, i < 56 ? i + 8 : -1].filter(
    (x) => x >= 0,
  );
function canonical(l, kind) {
  const keys = [];
  for (let flip = 0; flip < 2; flip++)
    for (let turn = 0; turn < 4; turn++) {
      const target = (i) => {
        let x = i % 8,
          y = i >> 3;
        if (flip) x = 7 - x;
        for (let k = 0; k < turn; k++) [x, y] = [7 - y, x];
        return y * 8 + x;
      };
      if (kind === "pairs") {
        const pairs = [];
        for (let i = 0; i < 64; i++)
          for (const j of near(i))
            if (j > i && l.solution[j] === l.solution[i])
              pairs.push([target(i), target(j)].sort((a, b) => a - b));
        pairs.sort((a, b) => a[0] - b[0]);
        keys.push(JSON.stringify(pairs));
      } else {
        const a = Array(64);
        for (let i = 0; i < 64; i++) a[target(i)] = l.clues[i];
        const names = new Map();
        keys.push(
          a
            .map((v) => {
              if (v < 0) return ".";
              if (!names.has(v)) names.set(v, names.size);
              return names.get(v);
            })
            .join(""),
        );
      }
    }
  return keys.sort()[0];
}
const independentPairs = levels.map((l) => canonical(l, "pairs")),
  independentClues = levels.map((l) => canonical(l, "clues"));
const findings = [];
for (const [ix, l] of levels.entries()) {
  assert.equal(l.number, ix + 1);
  assert.equal(l.clueCount, l.clues.filter((v) => v >= 0).length);
  assert.equal(l.clueFunctions.length, l.clueCount);
  assert.equal(l.logicalSequence.length, l.trace.length);
  for (const c of l.clueFunctions) {
    assert.equal(l.clues[c.cell], c.value);
    assert.ok(c.roles.length > 0, "clue has actual recorded role " + l.id + " " + c.cell);
    if (c.proofUsed === false) {
      assert.equal(c.firstUse, -1);
      assert.ok(
        /andaime|apoio|redund|escolhas/i.test(c.roles.join(" ")),
        "unused clue explicitly labeled scaffolding",
      );
    } else {
      assert.ok(c.firstUse >= 0);
      assert.ok(l.trace[c.firstUse].premises.includes(c.cell));
    }
  }
  if (ix > 1)
    assert.ok(
      independentPairs[ix] !== independentPairs[ix - 1] ||
        independentPairs[ix] !== independentPairs[ix - 2],
      "No same pair topology three consecutive",
    );
  const last = Array(64).fill(-1);
  for (const [si, step] of l.trace.entries()) {
    const expected = [
      ...new Set([...step.premises, step.cell].map((i) => last[i]).filter((i) => i >= 0)),
    ].sort((a, b) => a - b);
    assert.deepEqual(
      [...step.dependencies].sort((a, b) => a - b),
      expected,
      "trace dependency indices cite actual prior deductions",
    );
    last[step.cell] = si;
  }
  const witness = l.reasoning.focusWitness;
  function verifyRemote(w) {
    if (!w?.indices) return;
    assert.ok(w.indices.length > 1);
    assert.deepEqual(
      w.cells,
      w.indices.map((i) => l.trace[i].cell),
    );
    assert.deepEqual(
      w.steps,
      w.indices.map((i) => l.trace[i].text),
    );
    for (let k = 1; k < w.indices.length; k++)
      assert.ok(
        l.trace[w.indices[k]].dependencies.includes(w.indices[k - 1]),
        "remote path truly depends on preceding step",
      );
    const span = Math.max(
      ...w.cells.flatMap((i) =>
        w.cells.map((j) => Math.abs((i >> 3) - (j >> 3)) + Math.abs((i % 8) - (j % 8))),
      ),
    );
    assert.equal(w.span, span);
    assert.ok(span >= 6);
    assert.ok(w.indices.some((i) => l.trace[i].kind.includes("quota")));
    assert.ok(
      w.indices.some((i) =>
        ["mandatory-partner", "closed-pair", "isolation"].includes(l.trace[i].kind),
      ),
    );
  }
  verifyRemote(witness);
  verifyRemote(witness?.remote);
  const d = l.clues.map((v) => (v < 0 ? [0, 1, 2, 3] : [v]));
  let edge = 0,
    both = 0,
    horizontal = 0,
    vertical = 0;
  const witnesses = [];
  for (const [step, s] of l.trace.entries()) {
    if (s.kind === "mandatory-partner") {
      const v = s.after[0],
        center = s.premises.find(
          (i) => near(i).includes(s.cell) && d[i].length === 1 && d[i][0] === v,
        );
      if (center !== undefined) {
        if (center % 8 === 0 || center % 8 === 7 || center < 8 || center >= 56) edge++;
        const initial = near(center).filter((j) => l.clues[j] < 0 || l.clues[j] === v);
        if (
          initial.some((j) => Math.floor(j / 8) === Math.floor(center / 8)) &&
          initial.some((j) => j % 8 === center % 8)
        ) {
          both++;
          witnesses.push({ step, center, partner: s.cell, text: s.text });
        }
        if (center % 8 === s.cell % 8) vertical++;
        else horizontal++;
      }
    }
    d[s.cell] = s.after;
  }
  if (/canto/.test(l.discovery)) assert.ok(edge > 0, "edge/corner focus has witness");
  if (/orienta|Orient|Horizontal/.test(l.discovery))
    assert.ok(both > 0, "orientation focus initially permits both axes");
  findings.push({
    number: ix + 1,
    id: l.id,
    discovery: l.discovery,
    clues: l.clueCount,
    depth: l.reasoning.dependencyDepth,
    edgePartnerSteps: edge,
    initiallyAmbiguousOrientationSteps: both,
    horizontalPartnerSteps: horizontal,
    verticalPartnerSteps: vertical,
    orientationWitness: witnesses[0],
    groups: l.reasoning.counts["candidate-group"] ?? 0,
    refutations: l.reasoning.refutationLengths,
  });
}
assert.equal(new Set(independentClues).size, 80);
const sage = findings.slice(75);
for (let i = 1; i < 5; i++)
  assert.ok(
    sage[i].depth > sage[i - 1].depth,
    "five sage syntheses have increasing dependency depths",
  );
for (const f of findings.slice(45, 60))
  if (/Conjunto|coletiva/.test(f.discovery))
    assert.ok(f.groups > 0, "advanced collective focus has actual subset deduction");
for (const f of findings.slice(45))
  assert.ok(
    f.refutations.every((n) => n <= 10),
    "short refutations <=10 concrete steps",
  );
const compact = findings.slice(60, 75).filter((f) => f.clues >= 32 && f.refutations.length > 0);
assert.ok(
  compact.length >= 3,
  "Master has at least three compact high-clue refutation-required puzzles",
);
for (let i = 1; i < compact.length; i++)
  assert.ok(
    compact[i].number - compact[i - 1].number > 1,
    "compact Master challenges interleaved with broad chains",
  );

fs.writeFileSync(
  "tests/pacto80-independent-editorial-validation.json",
  JSON.stringify(
    {
      canonicalTopologies: new Set(independentPairs).size,
      canonicalClueLayouts: 80,
      noThreeConsecutiveTopologies: true,
      levels: findings,
    },
    null,
    2,
  ) + "\n",
);
console.log(
  "PASS independent editorial factual checks; subjective pacing still separately reviewed.",
);
