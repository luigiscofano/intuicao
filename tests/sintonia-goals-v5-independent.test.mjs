import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const root = process.env.SINTONIA_QA_ROOT || resolve("dist/sintonia");
const { CAMPAIGN, DIFFICULTIES } = await import(pathToFileURL(resolve(root, "campaign.mjs")));
const { CAMPAIGN: OLD } = await import(pathToFileURL(resolve(root, "campaign-v4.mjs")));
const E = await import(pathToFileURL(resolve(root, "engine.mjs")));
const G = await import(
  pathToFileURL(resolve(process.env.SINTONIA_GUARD_ROOT || root, "active-rules.mjs"))
);
const affected = [16, 31, 36, 45, 57, 58, 60, 74, 79];
function overlaps(l) {
  return l.boards.flatMap((b, i) =>
    ["plates", "switches"].flatMap((k) =>
      (b[k] || []).filter((x) => x.cell === b.goal).map((x) => [i, k, x.cell]),
    ),
  );
}
test("escopo nove fases,71definições exatas,80/6 e nenhum destino sobre botão", () => {
  assert.equal(CAMPAIGN.length, 80);
  assert.equal(DIFFICULTIES.length, 6);
  assert.deepEqual(
    Array.from({ length: 6 }, (_, d) => CAMPAIGN.filter((l) => l.difficulty === d).length),
    [15, 15, 15, 15, 15, 5],
  );
  assert.deepEqual(
    OLD.filter((l) => overlaps(l).length).map((l) => l.number),
    affected,
  );
  assert.equal(
    OLD.reduce((n, l) => n + overlaps(l).length, 0),
    10,
  );
  for (const [lindex, l] of CAMPAIGN.entries()) {
    assert.equal(l.number, lindex + 1);
    assert.equal(l.difficulty, OLD[lindex].difficulty);
    assert.deepEqual(overlaps(l), [], l.id);
    if (affected.includes(l.number)) {
      assert.notEqual(l.id, OLD[lindex].id);
      assert(!OLD.some((o) => o.id === l.id));
    } else assert.deepEqual(l, OLD[lindex]);
  }
  assert.equal(new Set(CAMPAIGN.map((l) => l.id)).size, 80);
});
test("80certificados validam e vencem pela primeira vez no último comando", () => {
  for (const l of CAMPAIGN) {
    assert(G.validateActiveSintoniaLevel(l).valid, l.id);
    let s = E.initialState(l);
    assert(!E.isWon(l, s));
    for (const [i, d] of l.solution.entries()) {
      const t = E.transition(l, s, d);
      assert(t.changed, l.id + " no-op");
      s = t.state;
      assert.equal(E.isWon(l, s), i === l.solution.length - 1, l.id);
    }
    assert(E.replay(l, l.solution).won);
  }
});
test("guard rejeita placa e interruptor sobre destino sem depender de tags e sem mutar JSON", () => {
  for (const kind of ["plates", "switches"]) {
    const l = structuredClone(CAMPAIGN[0]);
    l.mechanics = [];
    l.boards[0][kind] = [{ id: "qa-control", group: "qa-control", cell: l.boards[0].goal }];
    const before = JSON.stringify(l),
      r = G.validateActiveSintoniaLevel(l);
    assert.equal(r.valid, false);
    assert(r.errors.some((x) => /destino/i.test(x) && /Separe/.test(x)));
    assert.equal(JSON.stringify(l), before);
  }
  for (const n of affected) {
    assert.equal(G.validateActiveSintoniaLevel(OLD[n - 1]).valid, false);
  }
});
test("cada painel das nove fases participa e44padrões curtos não resolvem", () => {
  const dirs = ["up", "right", "down", "left"],
    patterns = [];
  for (const a of dirs) {
    patterns.push([a]);
    for (const b of dirs) if (a !== b) patterns.push([a, b], [a, a, b], [a, b, b]);
  }
  patterns.push(
    dirs,
    ["up", "left", "down", "right"],
    ["right", "up", "left", "down"],
    ["right", "down", "left", "up"],
  );
  for (const l of CAMPAIGN.filter((l) => affected.includes(l.number))) {
    let s = E.initialState(l),
      moved = l.boards.map(() => false);
    assert(l.boards.every((b) => b.start !== b.goal));
    for (const d of l.solution) {
      const t = E.transition(l, s, d);
      moved = moved.map((v, i) => v || t.state.positions[i] !== s.positions[i]);
      s = t.state;
    }
    assert(moved.every(Boolean), l.id);
    for (const p of patterns) {
      s = E.initialState(l);
      const seen = new Set();
      for (let step = 0; step < 256; step++) {
        const key = E.stateKey(s) + "/" + (step % p.length);
        if (seen.has(key)) break;
        seen.add(key);
        s = E.transition(l, s, p[step % p.length]).state;
        assert(!E.isWon(l, s), l.id + " shortcut " + p);
      }
    }
  }
});
