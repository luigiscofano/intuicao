import fs from "node:fs";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { applyAngles } from "./reflexos80-independent.mjs";
import { sprites } from "./reflexos-spacious-space.mjs";
import { traceLightWorld } from "../dist/light-world.mjs";
const before = JSON.parse(fs.readFileSync("dist/development/reflexos80/records.json")),
  after = JSON.parse(fs.readFileSync("dist/development/reflexos-spacious/records.json")),
  physics = JSON.parse(fs.readFileSync("tests/reflexos-spacious-independent-validation.json")),
  sb = JSON.parse(fs.readFileSync("tests/reflexos-spacious-space-baseline.json")),
  sa = JSON.parse(fs.readFileSync("tests/reflexos-spacious-space-final.json"));
const topo = (w) =>
    JSON.stringify(
      w.rays.map((r) => [
        r.status,
        r.reflections.map((h) => h.objectIndex),
        r.teleports.map((t) => t.portalId),
      ]),
    ),
  world = (l, c) => {
    let s = applyAngles(l, c.angles);
    if (c.sourceIndices) s.sources = c.sourceIndices.map((i) => s.sources[i]);
    return traceLightWorld(s);
  };
function clip(l) {
  return sprites(l).map((s) => {
    let minX = Infinity,
      minY = Infinity,
      maxX = -Infinity,
      maxY = -Infinity;
    for (const p of s.parts) {
      const pts = p.poly ?? [p.a, p.b],
        r = p.radius ?? 0;
      for (const q of pts) {
        minX = Math.min(minX, q.x - r);
        minY = Math.min(minY, q.y - r);
        maxX = Math.max(maxX, q.x + r);
        maxY = Math.max(maxY, q.y + r);
      }
    }
    return {
      id: s.id,
      clearance: Math.min(minX, minY, (l.width ?? 800) - maxX, (l.height ?? 460) - maxY),
      bounds: { minX, minY, maxX, maxY },
    };
  });
}
const issues = [],
  caseChanges = [],
  initialChanges = [],
  clipping = [],
  sizeIssues = [];
let checked = 0,
  winningTopologyChecks = 0,
  changed = 0;
for (let i = 0; i < 80; i++) {
  const b = before[i],
    a = after[i],
    bl = b.level,
    al = a.level;
  if (al.id !== bl.id) changed++;
  for (const c of a.cases ?? []) {
    if (!c.angles) continue;
    const w = world(al, c);
    checked++;
    if (c.expectedStatus && c.expectedStatus !== w.status)
      issues.push({ number: i + 1, case: c.id, expected: c.expectedStatus, actual: w.status });
    const old = b.cases?.find((x) => x.id === c.id);
    if (old?.angles) {
      const wb = world(bl, old);
      if (wb.status !== w.status)
        caseChanges.push({ number: i + 1, case: c.id, old: wb.status, new: w.status });
      if (wb.status === "target" && w.status === "target") {
        winningTopologyChecks++;
        if (topo(wb) !== topo(w))
          issues.push({ number: i + 1, case: c.id, type: "winning-topology-changed" });
      }
    }
  }
  for (const key of ["sources", "targets", "portals"]) {
    if (bl[key].length !== al[key].length) sizeIssues.push({ number: i + 1, key, type: "count" });
    bl[key].forEach((o, j) => {
      for (const k of ["radius", "angle", "color", "colors", "id", "pairId"])
        if (JSON.stringify(o[k]) !== JSON.stringify(al[key][j][k]))
          sizeIssues.push({ number: i + 1, key, j, k, before: o[k], after: al[key][j][k] });
    });
  }
  bl.objects.forEach((o, j) => {
    for (const k of ["type", "length", "width"])
      if (o[k] !== al.objects[j][k]) sizeIssues.push({ number: i + 1, object: j, k });
  });
  for (const mode of ["initial", "reference"]) {
    const bc = clip(mode === "reference" ? applyAngles(bl) : bl),
      ac = clip(mode === "reference" ? applyAngles(al) : al);
    for (const p of ac) {
      const q = bc.find((q) => q.id === p.id);
      if (p.clearance < -1e-7 && (q == null || p.clearance < q.clearance - 1e-7))
        clipping.push({
          number: i + 1,
          mode,
          id: p.id,
          before: q?.clearance ?? null,
          after: p.clearance,
          bounds: p.bounds,
        });
    }
  }
  if (traceLightWorld(bl).status !== traceLightWorld(al).status)
    initialChanges.push({
      number: i + 1,
      before: traceLightWorld(bl).status,
      after: traceLightWorld(al).status,
    });
}
const preservedFiles = [
  "dist/light-world.mjs",
  "dist/math.mjs",
  "dist/light-render.mjs",
  "dist/light-world-render.mjs",
  "dist/app.mjs",
  "dist/style.css",
  "dist/standard-controls.css",
];
const preservation = preservedFiles.map((path) => ({
  path,
  unchanged:
    crypto
      .createHash("sha256")
      .update(execFileSync("git", ["show", "bc9240ebd850f3b7d0710b36d8a0ce10319f7cb0:" + path]))
      .digest("hex") === crypto.createHash("sha256").update(fs.readFileSync(path)).digest("hex"),
}));
const min = (key) =>
  Math.min(...physics.levels.map((l) => l.perturbation.minima[key]).filter((v) => v !== null));
const result = {
  recordsSha256: crypto
    .createHash("sha256")
    .update(fs.readFileSync("dist/development/reflexos-spacious/records.json"))
    .digest("hex"),
  physics: physics.summary,
  physicsPassed: physics.passed,
  minima: Object.fromEntries(
    Object.keys(physics.levels[0].perturbation.minima).map((k) => [k, min(k)]),
  ),
  caseChecks: checked,
  winningTopologyChecks,
  caseChanges,
  initialChanges,
  issues,
  sizeIssues,
  newOrWorsenedClipping: clipping,
  preservation,
  spacing: {
    before: sb.summary,
    after: sa.summary,
    changedCount: changed,
    improvedInitial: sa.levels.filter(
      (l, i) => l.initial.minimum > sb.levels[i].initial.minimum + 1e-7,
    ).length,
    improvedReference: sa.levels.filter(
      (l, i) => l.reference.minimum > sb.levels[i].reference.minimum + 1e-7,
    ).length,
    remainingUnder8: sa.levels
      .filter((l) => Math.min(l.initial.minimum, l.reference.minimum) < 8 - 1e-7)
      .map((l) => ({
        number: l.number,
        initial: l.initial.minimum,
        reference: l.reference.minimum,
        perturbed: l.perturbations.minimum,
      })),
  },
};
fs.writeFileSync(
  "docs/reflexos-spacious/physics-and-space-summary.json",
  JSON.stringify(result, null, 2),
);
console.log(JSON.stringify(result, null, 2));
