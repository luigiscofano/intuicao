import fs from "node:fs";
import zlib from "node:zlib";
import { traceLightWorld } from "../dist/light-world.mjs";
const rs = JSON.parse(
  zlib.gunzipSync(fs.readFileSync("dist/development/reflexos-v5/evidence-records.json.gz")),
);
const apply = (l, a) => ({
  ...l,
  objects: l.objects.map((o, i) => ({ ...o, angle: a[i] ?? o.angle })),
});
const rows = [];
for (const z of rs) {
  const l = z.level,
    e = z.editorial,
    world = traceLightWorld(apply(l, l.solution)),
    hits = new Map(),
    angles = [],
    margins = [];
  for (const r of world.rays)
    for (const h of r.reflections) {
      const i = h.objectIndex,
        o = l.objects[i],
        a = (l.solution[i] * Math.PI) / 180,
        d = h.incoming;
      angles.push(
        (Math.atan2(
          Math.abs(d.x * Math.sin(a) - d.y * Math.cos(a)),
          Math.abs(d.x * Math.cos(a) + d.y * Math.sin(a)),
        ) *
          180) /
          Math.PI,
      );
      margins.push(o.length / 2 - Math.hypot(h.point.x - o.x, h.point.y - o.y));
      hits.set(i, [...(hits.get(i) || []), r.color]);
    }
  const shared = [...hits].filter(([i, c]) => new Set(c).size > 1).map(([i]) => i);
  const witnesses = [];
  for (const c of z.cases) {
    if (!c.angles) continue;
    const s = apply(l, c.angles),
      v = traceLightWorld(s);
    if (
      v.collisions.length &&
      s.sources.every((src) => traceLightWorld({ ...s, sources: [src] }).status === "target")
    )
      witnesses.push(c.id);
  }
  rows.push({
    number: l.number,
    id: l.id,
    primary: e.primaryConcept,
    other: e.complementaryConcepts,
    resources: e.resources,
    angle: Math.min(...angles),
    endmargin: Math.min(...margins),
    shared,
    conflicts: witnesses,
    deduction: e.centralDeduction,
    dependencies: e.dependencies,
    band: e.suggestedBand,
    solutionStatus: world.status,
  });
}
fs.writeFileSync("docs/reflexos80/editorial-candidates.json", JSON.stringify(rows, null, 2));
for (const x of rows) if (x.shared.length) console.log(JSON.stringify(x));
console.log("total", rows.length);
