import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createHash } from "node:crypto";
import {
  selectAccessoryPalette as select,
  accessoryPaletteDecision as decision,
  ANIMAL_COLOR_PROFILES as profiles,
  ACCESSORY_PALETTES,
  ACCESSORY_PALETTE_PROVENANCE as provenance,
} from "../dist/sintonia/accessory-palette.mjs";
const ids = Object.keys(profiles),
  report = {
    single: [],
    combos: 0,
    choices: { C: 0, D: 0, E: 0 },
    fallbacks: 0,
    minSelectedDistance: 1,
  };
function combos(k, start = 0, selected = []) {
  if (selected.length === k) return [selected];
  return ids.slice(start).flatMap((id, i) => combos(k, start + i + 1, [...selected, id]));
}
test("Medição corresponde exatamente aos arquivos atuais e às três paletas aprovadas", () => {
  assert.equal(ids.length, 16);
  const bytes = fs.readFileSync(
    new URL("../dist/sintonia/assets/chibi-user-roster.svg", import.meta.url),
  );
  assert.equal(createHash("sha256").update(bytes).digest("hex"), provenance.spriteSHA256);
  assert.deepEqual(
    Object.values(ACCESSORY_PALETTES).map((p) => [p.base, p.light, p.shade]),
    [
      ["#cf957d", "#f0ccb8", "#a76f59"],
      ["#7faaa9", "#c4dfd8", "#557f80"],
      ["#b09bc5", "#dfd2ea", "#88749e"],
    ],
  );
  for (const p of Object.values(profiles)) {
    assert(p.pixels > 0);
    assert(Math.abs(p.clusters.reduce((s, c) => s + c.share, 0) - 1) < 1e-10);
  }
});
test("16 animais isolados: ciclo, dados medidos e conflitos semânticos", () => {
  for (const animal of ids) {
    const result = decision({ number: 1 }, [animal]);
    report.single.push({ animal, compatible: result.compatible, distances: result.scores });
    for (let n = 1; n <= 9; n++) {
      assert.equal(select({ number: n }, [animal]), select({ number: n + 3 }, [animal]));
      if (animal === "arara") assert.notEqual(select(n, [animal]), "D");
      if (profiles[animal].warmShare >= 0.35) assert.notEqual(select(n, [animal]), "C");
      if (profiles[animal].purpleShare >= 0.35) assert.notEqual(select(n, [animal]), "E");
    }
  }
  assert.deepEqual(
    [1, 2, 3].map((n) => select(n, ["tuiuiu", "peixeboi"])),
    ["C", "D", "E"],
  );
  assert.equal(select(8, ["anta"]), select(8, ["peixeboi"]));
});
test("2500 combinações2–4: ordem/rotações/ciclo determinísticos, arara nuncaD", () => {
  for (const k of [2, 3, 4])
    for (const animals of combos(k)) {
      report.combos++;
      for (let n = 1; n <= 3; n++) {
        const r = decision({ number: n }, animals),
          chosen = r.id;
        assert(["C", "D", "E"].includes(chosen));
        report.choices[chosen]++;
        report.fallbacks += +r.fallback;
        report.minSelectedDistance = Math.min(report.minSelectedDistance, r.scores[chosen].minimum);
        assert.equal(chosen, select({ number: n }, [...animals].reverse()));
        for (let offset = 1; offset < k; offset++)
          assert.equal(
            chosen,
            select({ number: n }, [...animals.slice(offset), ...animals.slice(0, offset)]),
          );
        assert.equal(chosen, select({ number: n + 3 }, animals));
        assert.equal(chosen, select({ number: n, moves: 99, arbitrary: "ignored" }, animals));
        if (animals.includes("arara")) assert.notEqual(chosen, "D");
        if (!r.fallback) assert.equal(r.scores[chosen].conflicts.length, 0);
      }
      for (const id of ["endless-v3-123", "custom:fauna-2"])
        assert.equal(select({ id }, animals), select({ id }, [...animals].reverse()));
    }
  assert.equal(report.combos, 2500);
});
test("Sem aleatoriedade e fallback maximin determinístico quando3paletas conflitam", async () => {
  const original = Math.random;
  Math.random = () => {
    throw Error("random forbidden");
  };
  try {
    assert(["C", "D", "E"].includes(select({ id: "stable" }, ["arara", "mico"])));
  } finally {
    Math.random = original;
  }
  const source = fs.readFileSync(
    new URL("../dist/sintonia/accessory-palette.mjs", import.meta.url),
    "utf8",
  );
  assert(!source.includes("Math.random"));
  const synthetic = source.replace('"purpleShare":0', '"purpleShare":0.5');
  const { accessoryPaletteDecision: mock } = await import(
    "data:text/javascript;base64," + Buffer.from(synthetic).toString("base64")
  );
  const r = mock({ number: 2 }, ["tuiuiu", "arara", "mico"]);
  assert.equal(r.fallback, true);
  assert.notEqual(r.id, "D");
  const allowed = ["C", "E"];
  assert(
    Math.abs(r.scores[r.id].minimum - Math.max(...allowed.map((id) => r.scores[id].minimum))) <
      1e-12,
  );
});
test("Relatório auditável", () => {
  assert.equal(report.combos, 2500);
  assert.equal(
    Object.values(report.choices).reduce((a, b) => a + b, 0),
    7500,
  );
  assert.equal(report.fallbacks, 0);
});
