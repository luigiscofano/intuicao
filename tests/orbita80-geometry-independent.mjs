import assert from "node:assert/strict";
import { CAMPAIGN } from "../dist/orbita/campaign.mjs";
import { ringPath, movementPoint, validateOrbitaPresentation } from "../dist/orbita/ui.mjs";
import { createEngine } from "../dist/orbita/engine.mjs";
const TAU = 2 * Math.PI,
  EPS = 1e-3,
  mod = (x) => ((x % TAU) + TAU) % TAU;
// Independent geometric oracle, deliberately not importing topology validation.
function meetings(a, b) {
  const dx = b.cx - a.cx,
    dy = b.cy - a.cy,
    d = Math.hypot(dx, dy);
  assert.ok(d > 1e-7 || Math.abs(a.r - b.r) > EPS, "coincident circular rails");
  if (d < 1e-7 || d > a.r + b.r + 1e-7 || d < Math.abs(a.r - b.r) - 1e-7) return [];
  const x = (a.r * a.r - b.r * b.r + d * d) / (2 * d),
    h = Math.sqrt(Math.max(0, a.r * a.r - x * x)),
    p = { x: a.cx + (x * dx) / d, y: a.cy + (x * dy) / d };
  return h < 1e-3
    ? [p]
    : [
        { x: p.x - (h * dy) / d, y: p.y + (h * dx) / d },
        { x: p.x + (h * dy) / d, y: p.y - (h * dx) / d },
      ];
}
export function auditGeometry(l) {
  assert.ok(l.rings.length >= 1 && l.rings.length <= 5, `${l.id}: ring count`);
  const cells = new Map(l.cells.map((c) => [c.id, c])),
    pairCounts = {};
  let minimumHouseSpacing = Infinity,
    minimumForeignClearance = Infinity,
    minimumCrossAngle = Infinity,
    total = 0;
  for (const r of l.rings) {
    const g = r.geometry;
    assert.equal(g.type, "circle");
    assert.equal(g.rx ?? g.r, g.r);
    assert.equal(g.ry ?? g.r, g.r);
    assert.equal(r.path, undefined);
    assert.ok(g.r > 0 && [g.cx, g.cy, g.r].every(Number.isFinite));
    const angles = r.cells.map((id) => {
      const c = cells.get(id);
      assert.ok(c, `${l.id}: missing house`);
      assert.ok(
        Math.abs(Math.hypot(c.x - g.cx, c.y - g.cy) - g.r) < EPS,
        `${l.id}: off-circle house ${id}`,
      );
      return Math.atan2(c.y - g.cy, c.x - g.cx);
    });
    assert.ok(
      Math.abs(angles.reduce((s, a, i) => s + mod(angles[(i + 1) % angles.length] - a), 0) - TAU) <
        1e-5,
      `${l.id}: clockwise order`,
    );
    assert.equal((ringPath(l, r).match(/ A /g) ?? []).length, 2);
  }
  for (let i = 0; i < l.rings.length; i++)
    for (let j = i + 1; j < l.rings.length; j++) {
      const a = l.rings[i],
        b = l.rings[j],
        hits = meetings(a.geometry, b.geometry),
        shared = a.cells.filter((id) => b.cells.includes(id));
      assert.equal(shared.length, hits.length, `${l.id}: visual/logical ${a.id}/${b.id}`);
      assert.ok(shared.length <= 2);
      for (const p of hits)
        assert.equal(
          shared.filter((id) => Math.hypot(cells.get(id).x - p.x, cells.get(id).y - p.y) < EPS)
            .length,
          1,
          `${l.id}: unmarked/ambiguous intersection`,
        );
      if (hits.length === 2) {
        const ga = a.geometry,
          gb = b.geometry,
          d = Math.hypot(ga.cx - gb.cx, ga.cy - gb.cy),
          angle =
            (Math.acos(Math.min(1, Math.abs((ga.r ** 2 + gb.r ** 2 - d * d) / (2 * ga.r * gb.r)))) *
              180) /
            Math.PI;
        minimumCrossAngle = Math.min(minimumCrossAngle, angle);
        assert.ok(angle >= 19.999, `${l.id}: crossing angle ${angle}`);
      }
      pairCounts[a.id + b.id] = hits.length;
      total += hits.length;
    }
  for (let i = 0; i < l.cells.length; i++) {
    const c = l.cells[i],
      owners = l.rings.filter((r) => r.cells.includes(c.id));
    assert.ok(owners.length >= 1 && owners.length <= 2, `${l.id}: triple/unowned house`);
    for (let j = i + 1; j < l.cells.length; j++)
      minimumHouseSpacing = Math.min(
        minimumHouseSpacing,
        Math.hypot(c.x - l.cells[j].x, c.y - l.cells[j].y),
      );
    for (const r of l.rings.filter((r) => !r.cells.includes(c.id)))
      minimumForeignClearance = Math.min(
        minimumForeignClearance,
        Math.abs(Math.hypot(c.x - r.geometry.cx, c.y - r.geometry.cy) - r.geometry.r),
      );
  }
  assert.ok(minimumHouseSpacing >= 75.99, `${l.id}: house spacing ${minimumHouseSpacing}`);
  assert.ok(minimumForeignClearance >= 32.99, `${l.id}: foreign rail ${minimumForeignClearance}`);
  const e = createEngine(l),
    states = [e.initialState()];
  for (const move of l.solution) {
    const tr = e.transition(states.at(-1), move);
    assert.equal(tr.allowed, true);
    states.push(tr.state);
  }
  for (const state of states)
    for (const move of e.allowedMoves(state))
      for (const m of e.transition(state, move).movements) {
        const g = l.rings.find((r) => r.id === m.ring).geometry;
        for (const t of [0.1, 0.25, 0.5, 0.75, 0.9]) {
          const p = movementPoint(l, m, t);
          assert.ok(
            Math.abs(Math.hypot(p.x - g.cx, p.y - g.cy) - g.r) < EPS,
            `${l.id}: off-rail animation`,
          );
        }
      }
  assert.equal(validateOrbitaPresentation(l).valid, true, `${l.id}: badges/rail presentation`);
  return {
    id: l.id,
    rings: l.rings.length,
    pairCounts,
    total,
    minimumHouseSpacing,
    minimumForeignClearance: Number.isFinite(minimumForeignClearance)
      ? minimumForeignClearance
      : null,
    minimumCrossAngle: Number.isFinite(minimumCrossAngle) ? minimumCrossAngle : null,
  };
}
const records = CAMPAIGN.map(auditGeometry);
assert.equal(records.length, 80);
console.log(
  JSON.stringify({
    pass: true,
    levels: records.length,
    minimumHouseSpacing: Math.min(...records.map((r) => r.minimumHouseSpacing)),
    records,
  }),
);
