import fs from "node:fs";
import { traceLightWorld } from "../dist/light-world.mjs";
import { applyAngles } from "./reflexos80-independent.mjs";
const r = JSON.parse(fs.readFileSync("dist/development/reflexos80/records.json")),
  core = JSON.parse(
    fs.readFileSync("tests/reflexos-spacious-wall-core-candidates.json"),
  ).candidates,
  relaxed = JSON.parse(
    fs.readFileSync("tests/reflexos-spacious-wall-relaxed-candidates.json"),
  ).candidates;
const selected = [...core.filter((c) => c.number !== 76)].sort((a, b) => a.number - b.number);
for (const c of selected) {
  const rec = r[c.number - 1],
    l = rec.level,
    withWall = { ...l, objects: [...l.objects, c.wall] };
  let tested = 0,
    targetPreserved = 0,
    fullTargetPreserved = 0,
    failures = [],
    statusChanges = [];
  const seen = new Set();
  for (const ca of rec.cases) {
    if (!ca.angles) continue;
    const key = JSON.stringify(ca.angles);
    if (seen.has(key)) continue;
    seen.add(key);
    const before = applyAngles(l, ca.angles),
      after = applyAngles(withWall, ca.angles);
    const fullBefore = traceLightWorld(before),
      fullAfter = traceLightWorld(after);
    if (fullBefore.status !== fullAfter.status)
      statusChanges.push([ca.id, fullBefore.status, fullAfter.status]);
    if (fullBefore.status === "target") {
      if (fullAfter.status !== "target") failures.push([ca.id, "joint"]);
      else fullTargetPreserved++;
    }
    for (const src of l.sources) {
      tested++;
      const b = traceLightWorld({ ...before, sources: [src] }),
        a = traceLightWorld({ ...after, sources: [src] });
      if (b.status === "target") {
        if (a.status !== "target") failures.push([ca.id, src.color]);
        else targetPreserved++;
      }
    }
  }
  if (failures.length) throw Error(JSON.stringify(failures));
  c.coreMatrix = {
    uniqueConfigurations: seen.size,
    individualTests: tested,
    targetPathsPreserved: targetPreserved,
    fullTargetConfigurationsPreserved: fullTargetPreserved,
    failures,
    fullStatusChanges: statusChanges,
  };
  if (statusChanges.length) throw Error(JSON.stringify(statusChanges));
  const solution = traceLightWorld(applyAngles(l)),
    ray = solution.rays[c.ablation.sourceIndex];
  c.ablation.referenceMirrorRoute = ray.reflections.map((h) => h.objectIndex);
  c.ablation.referencePortalRoute = ray.teleports.map((t) => t.portalId);
  const pseg = (p, a, b) => {
    const dx = b.x - a.x,
      dy = b.y - a.y,
      t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
  };
  const wr = (c.wall.angle * Math.PI) / 180,
    wa = {
      x: c.wall.x - (Math.cos(wr) * c.wall.length) / 2,
      y: c.wall.y - (Math.sin(wr) * c.wall.length) / 2,
    },
    wb = {
      x: c.wall.x + (Math.cos(wr) * c.wall.length) / 2,
      y: c.wall.y + (Math.sin(wr) * c.wall.length) / 2,
    };
  const envelopes = [
    ...l.objects.map((p) => ({ p, r: Math.max(p.length / 2 + 4, 66), kind: "mirror-and-grip" })),
    ...l.sources.map((p) => ({ p, r: 24, kind: "source-hit" })),
    ...l.targets.map((p) => ({ p, r: (p.radius ?? 22) + 1, kind: "target" })),
    ...l.portals.map((p) => ({ p, r: (p.radius ?? 16) + 22, kind: "portal-including-label" })),
  ];
  c.conservativeActiveEnvelopeClearance = envelopes
    .map((o) => ({ kind: o.kind, gap: pseg(o.p, wa, wb) - o.r - 6 }))
    .sort((a, b) => a.gap - b.gap)[0];
  c.purpose = `Parede absorvente em (${c.wall.x.toFixed(1)}, ${c.wall.y.toFixed(1)}) fecha um percurso adicional de ${c.ablation.color} pelo(s) espelho(s) ${c.ablation.alternativeMirrorRoute.map((i) => "E" + (i + 1)).join("→")}${c.ablation.alternativePortalRoute.length ? " e portal(is) " + c.ablation.alternativePortalRoute.join("→") : ""}. Sem esta parede, o trajeto atinge o alvo; com ela, termina na parede. As ${targetPreserved} chegadas locais válidas das ${seen.size} configurações narrativas originais continuam válidas; a parede organiza o espaço sem substituir a dedução de compatibilidade por uma simples eliminação do domínio principal.`;
}
const result = {
  count: selected.length,
  selectedLevelNumbers: selected.map((c) => c.number),
  baselineWallLevels: 23,
  proposedWallLevels: 23 + selected.length,
  baselineWallFreeConflictLevels: 51,
  proposedWallFreeConflictLevels: 51 - selected.length,
  scope:
    "Only wall proposals; no production level changes. Preserve all named core target paths, reference and +/-0.5, plus full conflict witness. Extra finite-shortcut target route is physically blocked; need replay after any object-spacing changes.",
  limits:
    "Finite angular samples do not certify continuous space. No claim that every wall is universally required by all possible solutions. Sage76 intentionally remains open; forcing extra walls would remove named logical options.",
  candidates: selected,
};
fs.writeFileSync("tests/reflexos-spacious-wall-candidates.json", JSON.stringify(result, null, 2));
console.log(
  JSON.stringify({
    count: result.count,
    levels: result.selectedLevelNumbers,
    corePaths: selected.reduce((s, c) => s + c.coreMatrix.targetPathsPreserved, 0),
  }),
);
