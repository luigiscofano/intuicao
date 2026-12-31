import fs from "node:fs";
import { spacing } from "./reflexos-spacious-space.mjs";
import { applyAngles, metrics } from "./reflexos80-independent.mjs";
import { traceLightWorld } from "../dist/light-world.mjs";
const rs = JSON.parse(fs.readFileSync("dist/development/reflexos80/records.json"));
const ns = process.argv.slice(2).map(Number);
const output = [];
function score(l) {
  const ps = [...spacing(l).pairs, ...spacing(applyAngles(l)).pairs];
  return ps.reduce((s, p) => s + Math.max(0, 14 - p.clearance) ** 2, 0);
}
const idx = (l, id) => {
  let [k, n] = id.split(":");
  return l[
    { source: "sources", target: "targets", portal: "portals", mirror: "objects", wall: "objects" }[
      k
    ]
  ][+n];
};
function valid(l, r, perturb = false) {
  const s = applyAngles(l),
    w = traceLightWorld(s);
  if (w.status !== "target" || traceLightWorld(l).status === "target") return false;
  const m = metrics(s, w);
  if (m.minIncidence < 30 - 1e-8) return false;
  for (const c of r.cases) {
    let s = applyAngles(l, c.angles);
    if (c.sourceIndices) s.sources = c.sourceIndices.map((i) => s.sources[i]);
    const result = traceLightWorld(s);
    if (result.status !== c.expectedStatus) return false;
    if (c.expectedStatus === "target") {
      const prior = applyAngles(r.level, c.angles);
      if (c.sourceIndices) prior.sources = c.sourceIndices.map((i) => prior.sources[i]);
      const route = (w) =>
        JSON.stringify(
          w.rays.map((r) => [
            r.reflections.map((h) => h.objectIndex),
            r.teleports.map((p) => p.portalId),
          ]),
        );
      if (route(result) !== route(traceLightWorld(prior))) return false;
    }
  }
  if (perturb) {
    for (let mask = 0; mask < 2 ** l.solution.length; mask++) {
      let s = applyAngles(
          l,
          l.solution.map((a, i) => a + ((mask >> i) & 1 ? 0.5 : -0.5)),
        ),
        w = traceLightWorld(s);
      if (w.status !== "target") return false;
      let m = metrics(s, w);
      if (
        m.minMirrorEndpointMargin < 10 ||
        [
          m.minWallClearance,
          m.minTargetTransverseMargin,
          m.minPortalTransverseMargin,
          m.minDifferentColorPathDistance,
        ].some((x) => x !== null && x < 5)
      )
        return false;
    }
  }
  return true;
}
for (const n of ns) {
  const r = rs[n - 1];
  let l = structuredClone(
      process.env.START
        ? (JSON.parse(fs.readFileSync(process.env.START)).find((x) => x.number === n)?.level ??
            r.level)
        : r.level,
    ),
    before = score(l),
    best = before;
  const edits = [];
  for (let round = 0; round < 12; round++) {
    const pairs = [...spacing(l).worst, ...spacing(applyAngles(l)).worst]
      .filter((p) => p.clearance < 14)
      .sort((a, b) => a.clearance - b.clearance);
    if (!pairs.length) break;
    let chosen = null,
      chosenScore = best;
    const ids = [...new Set(pairs.slice(0, 5).flatMap((p) => [p.a, p.b]))];
    for (const id of ids) {
      const original = idx(l, id);
      if (id.startsWith("wall")) continue;
      let dirs = [];
      if (id.startsWith("source")) {
        const a = (original.angle * Math.PI) / 180;
        dirs.push([Math.cos(a), Math.sin(a)]);
      }
      const w = traceLightWorld(applyAngles(l));
      for (const ray of w.rays) {
        for (const s of ray.segments) {
          const d = Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y);
          dirs.push([(s.b.x - s.a.x) / d, (s.b.y - s.a.y) / d]);
        }
      }
      for (let k = 0; k < 8; k++)
        dirs.push([Math.cos((k * Math.PI) / 4), Math.sin((k * Math.PI) / 4)]);
      dirs = [...new Map(dirs.map((d) => [d.map((x) => x.toFixed(3)).join(), d])).values()];
      for (const dist of process.env.FINE
        ? [2, 4, 6, 12, 20, 28, -2, -4, -6, -12, -20, -28]
        : [8, 16, 24, 40, 60, -8, -16, -24, -40, -60])
        for (const dir of dirs) {
          let q = structuredClone(l),
            o = idx(q, id);
          o.x += dir[0] * dist;
          o.y += dir[1] * dist;
          if (o.x < 25 || o.x > 775 || o.y < 28 || o.y > 420) continue;
          let sc = score(q);
          if (sc >= chosenScore - 0.01) continue;
          if (!valid(q, r) || !valid(q, r, true)) continue;
          chosen = q;
          chosenScore = sc;
        }
    }
    if (!chosen) break;
    edits.push({ round, scoreBefore: best, scoreAfter: chosenScore });
    l = chosen;
    best = chosenScore;
  }
  output.push({
    number: n,
    level: l,
    scoreBefore: before,
    scoreAfter: best,
    initial: spacing(l).minimum,
    reference: spacing(applyAngles(l)).minimum,
    edits,
  });
  console.log(
    JSON.stringify({
      n,
      before,
      after: best,
      initial: spacing(l).minimum,
      ref: spacing(applyAngles(l)).minimum,
      moves: edits.length,
    }),
  );
  fs.writeFileSync(
    process.env.OUT ?? "tests/reflexos-spacious-generic-candidates.json",
    JSON.stringify(output, null, 2),
  );
}
