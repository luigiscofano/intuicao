import fs from "node:fs";
import { traceLightWorld, lightSegmentIntersection } from "../dist/light-world.mjs";
import { applyAngles, metrics } from "./reflexos80-independent.mjs";
const records = JSON.parse(fs.readFileSync("dist/development/reflexos80/records.json")),
  extra = [
    ...JSON.parse(fs.readFileSync("tests/reflexos-spacious-35-strict.json")),
    ...JSON.parse(fs.readFileSync("tests/reflexos-spacious-extra-candidates.json")),
  ],
  base = JSON.parse(fs.readFileSync("tests/reflexos-spacious-wall-candidates.json"));
const ps = (p, a, b) => {
    const dx = b.x - a.x,
      dy = b.y - a.y,
      t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
  },
  sd = (a, b, c, d) =>
    lightSegmentIntersection(a, b, c, d)
      ? 0
      : Math.min(ps(a, c, d), ps(b, c, d), ps(c, a, b), ps(d, a, b));
const topology = (x) =>
  JSON.stringify(
    x.rays.map((r) => [
      r.color,
      r.reflections.map((h) => h.objectIndex),
      r.teleports.map((t) => t.portalId),
    ]),
  );
const out = [];
for (const candidate of base.candidates) {
  const c = structuredClone(candidate),
    r = records[c.number - 1],
    l = extra.find((x) => x.number === c.number)?.level ?? r.level,
    w = { ...l, objects: [...l.objects, c.wall] },
    m = l.solution.length,
    errors = [],
    core = { tests: 0, targetPreserved: 0, fullStatusesPreserved: 0, statusChanges: [] };
  for (const ca of r.cases) {
    const a = applyAngles(l, ca.angles),
      b = applyAngles(w, ca.angles);
    if (ca.sourceIndices) {
      a.sources = ca.sourceIndices.map((i) => a.sources[i]);
      b.sources = ca.sourceIndices.map((i) => b.sources[i]);
    }
    const wa = traceLightWorld(a),
      wb = traceLightWorld(b);
    if (wa.status !== wb.status) core.statusChanges.push([ca.id, wa.status, wb.status]);
    else core.fullStatusesPreserved++;
    for (const src of l.sources) {
      core.tests++;
      const ia = traceLightWorld({ ...applyAngles(l, ca.angles), sources: [src] }),
        ib = traceLightWorld({ ...applyAngles(w, ca.angles), sources: [src] });
      if (ia.status === "target") {
        if (ib.status !== "target") errors.push(["core-target-blocked", ca.id, src.color]);
        else {
          core.targetPreserved++;
          if (topology(ia) !== topology(ib))
            errors.push(["core-winning-itinerary-changed", ca.id, src.color]);
        }
      }
    }
  }
  if (core.statusChanges.length) errors.push(["core-status-changes", core.statusChanges]);
  const ab0 = traceLightWorld({
      ...applyAngles(l, c.ablation.angles),
      sources: [l.sources[c.ablation.sourceIndex]],
    }),
    ab1 = traceLightWorld({
      ...applyAngles(w, c.ablation.angles),
      sources: [l.sources[c.ablation.sourceIndex]],
    });
  if (ab0.status !== "target" || ab1.rays[0].status !== "wall")
    errors.push(["ablation-invalid", ab0.status, ab1.status]);
  const wit = applyAngles(w, c.preservedConflictWitness.angles),
    wj = traceLightWorld(wit),
    wi = wit.sources.map((src) => traceLightWorld({ ...wit, sources: [src] }));
  if (!wj.collisions.length || !wi.every((x) => x.status === "target"))
    errors.push(["witness-lost"]);
  const probes = [
    l.solution,
    ...l.solution.flatMap((_, i) =>
      [-0.5, 0.5].map((d) => l.solution.map((a, j) => a + (i === j ? d : 0))),
    ),
    ...Array.from({ length: 2 ** m }, (_, b) =>
      l.solution.map((a, i) => a + ((b >> i) & 1 ? 0.5 : -0.5)),
    ),
  ];
  const wm = {},
    wr = (c.wall.angle * Math.PI) / 180,
    a = {
      x: c.wall.x - (Math.cos(wr) * c.wall.length) / 2,
      y: c.wall.y - (Math.sin(wr) * c.wall.length) / 2,
    },
    b = {
      x: c.wall.x + (Math.cos(wr) * c.wall.length) / 2,
      y: c.wall.y + (Math.sin(wr) * c.wall.length) / 2,
    };
  let beam = Infinity;
  for (const angles of probes) {
    const s = applyAngles(w, angles),
      world = traceLightWorld(s);
    if (world.status !== "target") errors.push(["perturb-failure", angles]);
    const met = metrics(s, world);
    for (const [k, v] of Object.entries(met))
      if (typeof v === "number") wm[k] = Math.min(wm[k] ?? Infinity, v);
    for (const ray of world.rays)
      for (const seg of ray.segments) beam = Math.min(beam, sd(a, b, seg.a, seg.b) - 6);
  }
  const envelopes = [
    ...l.objects.map((p) => ({ p, r: Math.max(p.length / 2 + 4, 66), kind: "mirror-and-grip" })),
    ...l.sources.map((p) => ({ p, r: 24, kind: "source-hit" })),
    ...l.targets.map((p) => ({ p, r: (p.radius ?? 22) + 1, kind: "target" })),
    ...l.portals.map((p) => ({ p, r: (p.radius ?? 16) + 22, kind: "portal-including-label" })),
  ];
  const gap = envelopes
    .map((o) => ({ kind: o.kind, gap: ps(o.p, a, b) - o.r - 6 }))
    .sort((a, b) => a.gap - b.gap)[0];
  if (gap.gap < 12) errors.push(["object-spacing", gap]);
  if (beam < 8) errors.push(["beam-clearance", beam]);
  Object.assign(c, {
    integration: {
      spacingChanged: extra.some((x) => x.number === c.number),
      coreCases: core,
      ablation: { withoutWall: ab0.status, withWall: ab1.rays[0].status },
      conflict: { joint: wj.status, individual: wi.map((x) => x.status) },
      perturbation: { count: probes.length, metrics: wm },
      activeEnvelopeClearance: gap,
      referencePathClearance: beam,
      errors,
    },
    passed: !errors.length,
  });
  out.push(c);
  console.log(c.number, JSON.stringify(c.integration));
}
fs.writeFileSync(
  "tests/reflexos-spacious-wall-final.json",
  JSON.stringify(
    {
      passed: out.every((c) => c.passed),
      count: out.length,
      levels: out.map((c) => c.number),
      candidates: out,
    },
    null,
    2,
  ),
);
