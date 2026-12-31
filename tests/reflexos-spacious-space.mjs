// Independent conservative object-edge spacing diagnostic. Never changes the production scene.
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { segment, wallPolygon } from "../dist/math.mjs";
import { applyAngles } from "./reflexos80-independent.mjs";
const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
  cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x),
  ps = (p, a, b) => {
    const dx = b.x - a.x,
      dy = b.y - a.y,
      t = Math.max(
        0,
        Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)),
      );
    return d(p, { x: a.x + t * dx, y: a.y + t * dy });
  };
const intersects = (a, b, c, e) => {
  const c1 = cross(a, b, c),
    c2 = cross(a, b, e),
    c3 = cross(c, e, a),
    c4 = cross(c, e, b);
  return (
    c1 * c2 <= 0 &&
    c3 * c4 <= 0 &&
    Math.max(Math.min(a.x, b.x), Math.min(c.x, e.x)) <=
      Math.min(Math.max(a.x, b.x), Math.max(c.x, e.x)) + 1e-8 &&
    Math.max(Math.min(a.y, b.y), Math.min(c.y, e.y)) <=
      Math.min(Math.max(a.y, b.y), Math.max(c.y, e.y)) + 1e-8
  );
};
const ss = (a, b, c, e) =>
  intersects(a, b, c, e) ? 0 : Math.min(ps(a, c, e), ps(b, c, e), ps(c, a, b), ps(e, a, b));
const inside = (p, poly) =>
  poly.every((a, i) => cross(a, poly[(i + 1) % poly.length], p) >= -1e-8) ||
  poly.every((a, i) => cross(a, poly[(i + 1) % poly.length], p) <= 1e-8);
const pointPoly = (p, poly) => {
  const v = Math.min(...poly.map((a, i) => ps(p, a, poly[(i + 1) % poly.length])));
  return inside(p, poly) ? -v : v;
};
const rect = (x, y, w, h) => ({
  poly: [
    { x, y },
    { x: x + w, y },
    { x: x + w, y: y + h },
    { x, y: y + h },
  ],
  radius: 0,
});
const capsule = (a, b, radius) => ({ a, b, radius });
const circle = (p, r) => capsule(p, p, r);
function partDistance(a, b) {
  if (!a.poly && !b.poly) return ss(a.a, a.b, b.a, b.b) - a.radius - b.radius;
  if (a.poly && !b.poly) [a, b] = [b, a];
  if (b.poly && !a.poly) {
    const v = Math.min(
      pointPoly(a.a, b.poly),
      pointPoly(a.b, b.poly),
      ...b.poly.map((p, i) => ss(a.a, a.b, p, b.poly[(i + 1) % b.poly.length])),
    );
    return v - a.radius - (b.radius ?? 0);
  }
  const v = Math.min(
    ...a.poly.flatMap((p, i) =>
      b.poly.map((q, j) =>
        ss(p, a.poly[(i + 1) % a.poly.length], q, b.poly[(j + 1) % b.poly.length]),
      ),
    ),
    ...a.poly.map((p) => pointPoly(p, b.poly)),
    ...b.poly.map((p) => pointPoly(p, a.poly)),
  );
  return v - (a.radius ?? 0) - (b.radius ?? 0);
}
export function sprites(l, { sweep = false, interaction = false } = {}) {
  const out = [];
  for (const [i, s] of l.sources.entries())
    out.push({ id: `source:${i}`, kind: "source", parts: [circle(s, 24)] });
  for (const [i, t] of l.targets.entries())
    out.push({ id: `target:${i}`, kind: "target", parts: [circle(t, (t.radius ?? 22) + 1)] });
  for (const [i, p] of (l.portals ?? []).entries()) {
    const r = p.radius ?? 15,
      labelWidth = p.colors == null ? 27 : Math.max(9, p.colors.length * 9);
    out.push({
      id: `portal:${i}`,
      kind: "portal",
      parts: [circle(p, r + 5), rect(p.x - labelWidth / 2, p.y + r + 10, labelWidth, 11)],
    });
  }
  for (const [i, o] of l.objects.entries()) {
    if (o.type === "wall") {
      out.push({ id: `wall:${i}`, kind: "wall", parts: [{ poly: wallPolygon(o), radius: 0.5 }] });
      continue;
    }
    const s = segment(o),
      grip = segment({ ...o, length: Math.min(o.length, 104) }).b;
    out.push({
      id: `mirror:${i}`,
      kind: "mirror",
      parts: sweep
        ? [
            circle(
              o,
              Math.max(o.length / 2 + (interaction ? 15 : 3), Math.min(o.length, 104) / 2 + 14.75),
            ),
          ]
        : [
            capsule(s.a, s.b, interaction ? 15 : 3),
            circle(grip, 14.75),
            circle(o, 6),
            rect(o.x + 10, o.y - 21, String(i + 1).length * 7, 13),
          ],
    });
  }
  return out;
}
export function spacing(l, options = {}) {
  const sp = sprites(l, options),
    pairs = [];
  for (let i = 0; i < sp.length; i++)
    for (let j = i + 1; j < sp.length; j++) {
      const a = sp[i],
        b = sp[j];
      pairs.push({
        a: a.id,
        b: b.id,
        kinds: [a.kind, b.kind],
        clearance: Math.min(...a.parts.flatMap((pa) => b.parts.map((pb) => partDistance(pa, pb)))),
      });
    }
  pairs.sort((a, b) => a.clearance - b.clearance);
  return {
    minimum: pairs[0]?.clearance ?? null,
    overlapPairs: pairs.filter((p) => p.clearance < 0),
    under8Pairs: pairs.filter((p) => p.clearance < 8),
    worst: pairs.slice(0, 8),
    pairs,
  };
}
export function auditSpace(level) {
  const l = level.level ?? level,
    initial = spacing(l),
    reference = spacing(applyAngles(l)),
    sweep = spacing(l, { sweep: true }),
    interactionReference = spacing(applyAngles(l), { interaction: true }),
    probes = [];
  for (let i = 0; i < l.solution.length; i++)
    for (const delta of [-0.5, 0.5]) {
      const a = [...l.solution];
      a[i] += delta;
      probes.push({ kind: "individual", i, delta, angles: a });
    }
  for (let mask = 0; mask < 2 ** l.solution.length; mask++)
    probes.push({
      kind: "corner",
      mask,
      angles: l.solution.map((a, i) => a + ((mask >> i) & 1 ? 0.5 : -0.5)),
    });
  let minimum = Infinity,
    worst = null,
    overlapTests = 0;
  for (const p of probes) {
    const s = spacing(applyAngles(l, p.angles));
    if (s.minimum < minimum) {
      minimum = s.minimum;
      worst = { ...p, pair: s.worst[0] };
    }
    if (s.overlapPairs.length) overlapTests++;
  }
  return {
    id: l.id,
    number: l.number,
    objects: sprites(l).length,
    initial,
    reference,
    fullRotationEnvelope: sweep,
    interactionReference,
    perturbations: { tests: probes.length, minimum, worst, overlapTests },
  };
}
export function auditCampaign(records) {
  const levels = records.map(auditSpace);
  return {
    method: {
      sources:
        "Conservative radius24 includes invisible click disk; visible nozzle22/ring21 fit inside.",
      targets: "radius+1 stroke",
      portals:
        "halo radius+5 and label rectangle (estimated font bounds); actual label height11/width27 universal or9 per symbol.",
      mirrors:
        "frame capsule radius3; center circle6; grip radius14.75 at distance≤52; number estimated rectangle. Interaction variant uses transparent hitline halfwidth15.",
      walls: "Physical polygon plus0.5 stroke.",
      fullRotationEnvelope:
        "Conservative complete rotation disk; overlap flags potential angular collision, not inevitable overlap at a playable angle.",
      limitation:
        "Labels use explicit conservative font-size estimates, not rendered glyph bounds. Negative poly overlap magnitude is diagnostic, not exact minimum translation. Does not include animated beam decorations or normal marks.",
    },
    summary: {
      levels: levels.length,
      initialOverlapLevels: levels.filter((l) => l.initial.overlapPairs.length).length,
      referenceOverlapLevels: levels.filter((l) => l.reference.overlapPairs.length).length,
      perturbedOverlapLevels: levels.filter((l) => l.perturbations.overlapTests).length,
      initialMinimum: Math.min(...levels.map((l) => l.initial.minimum)),
      referenceMinimum: Math.min(...levels.map((l) => l.reference.minimum)),
      perturbedMinimum: Math.min(...levels.map((l) => l.perturbations.minimum)),
    },
    levels,
  };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const r = JSON.parse(
    fs.readFileSync(
      process.argv[2] ?? new URL("../dist/development/reflexos80/records.json", import.meta.url),
    ),
  );
  const a = auditCampaign(r);
  fs.writeFileSync(
    process.argv[3] ?? new URL("./reflexos-spacious-space-baseline.json", import.meta.url),
    JSON.stringify(a, null, 2),
  );
  console.log(JSON.stringify(a.summary));
  console.log(
    JSON.stringify(
      a.levels
        .sort((a, b) => a.reference.minimum - b.reference.minimum)
        .slice(0, 15)
        .map((l) => ({
          n: l.number,
          id: l.id,
          initial: l.initial.minimum,
          ref: l.reference.minimum,
          worst: l.reference.worst.slice(0, 2),
        })),
    ),
  );
}
