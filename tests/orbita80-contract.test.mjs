import test from "node:test";
import assert from "node:assert/strict";
import { CATALOG as levels } from "../dist/orbita/catalog.mjs";
import { CATALOG as old } from "../dist/orbita/catalog-legacy1000.mjs";
import { replay, createEngine } from "../dist/orbita/engine.mjs";
import { referencePermutationEvidence } from "../dist/orbita/design-evidence.mjs";
test("80-level quota, progression, discoveries and all structural families", () => {
  assert.equal(levels.length, 80);
  assert.equal(new Set(levels.map((l) => l.id)).size, 80);
  assert.deepEqual(
    levels.map((l) => l.editorialLevel),
    Array.from({ length: 80 }, (_, i) => i + 1),
  );
  for (let i = 0; i < 6; i++) {
    const group = levels.filter((l) => l.editorialTierIndex === i);
    assert.equal(group.length, i === 5 ? 5 : 15);
    assert(group.every((l) => l.difficulty === [0, 1, 2, 3, 4, 4][i]));
    if (i >= 2) assert(group.filter((l) => !l.specialRules.length).length >= (i === 5 ? 2 : 4));
  }
  assert(levels.filter((l) => !l.specialRules.length).length >= 48);
  assert(levels.slice(0, 3).every((l) => l.rings.length === 1));
  assert.equal(levels[3].rings.length, 2);
  assert.equal(
    levels.findIndex((l) => l.specialRules.some((s) => s.kind === "step")),
    30,
  );
  assert.equal(
    levels.findIndex((l) => l.specialRules.some((s) => s.kind === "gear")),
    40,
  );
  assert.equal(
    levels.findIndex((l) => l.specialRules.some((s) => s.kind === "sensor")),
    48,
  );
  assert.equal(
    levels.findIndex((l) => l.rings.length === 4),
    45,
  );
  assert.equal(
    levels.findIndex((l) => l.rings.length === 5),
    60,
  );
  assert(levels.slice(60).some((l) => l.rings.length === 2 && !l.specialRules.length));
  for (let i = 2; i < 80; i++)
    assert(
      !(
        levels[i].editorialDiscovery === levels[i - 1].editorialDiscovery &&
        levels[i].editorialDiscovery === levels[i - 2].editorialDiscovery
      ),
    );
  const fs = new Set(levels.flatMap((l) => [l.family, ...(l.authorship.secondaryFamilies ?? [])]));
  for (const f of [
    "pair",
    "unequal",
    "chain",
    "reserve",
    "lens",
    "mixed-lengths",
    "cross-restoration",
    "reserve-orbit",
    "localized-effect",
    "redundant-circuit",
    "triangle",
    "step-network",
    "separate-gears",
    "satellites",
    "alternative-sensor",
    "circuit",
    "multiple-bottlenecks",
    "orbital-ladder",
    "mesh",
    "star-five",
  ])
    assert(fs.has(f), f);
});
test("every inverse shuffle replays from its solved arrangement; special introductions have causal witnesses", () => {
  for (const l of levels) {
    const e = createEngine(l);
    assert(!e.isWon(e.initialState()));
    const goal = { occupancy: l.authorship.solvedArrangement, moves: 0 };
    assert(e.isWon(goal));
    const shuffle = replay(l, l.authorship.scramble, { state: goal });
    assert(shuffle.valid);
    assert.equal(e.key(shuffle.state), e.key(e.initialState()));
    assert(replay(l, l.solution).solved);
  }
  const l = levels[48],
    w = l.authorship.sensorNecessityWitness;
  assert(w);
  assert.notEqual(l.initial[w.cell], l.targets[w.cell]);
  for (const c of l.commands.filter((c) => c.id !== w.command))
    assert(!c.turns.some((t) => l.rings.find((r) => r.id === t.ring).cells.includes(w.cell)));
  assert(referencePermutationEvidence(levels[77]).localizedCertificates.length);
  assert(levels[78].commands.some((c) => c.requires.length && c.turns.length > 1));
});
test("full source reservoir retained rather than truncating first80", () => {
  assert.equal(old.length, 1000);
  assert(levels.some((l) => l.editorialOrigin.sourceLevel > 970));
  assert(levels.some((l) => l.editorialOrigin.sourceLevel > 800 && l.rings.length === 2));
});
