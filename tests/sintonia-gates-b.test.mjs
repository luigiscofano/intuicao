import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { accessoryEdgeIcon } from "../dist/sintonia/accessory-art.mjs";
const refs = [
  '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="32" viewBox="0 0 16 32" shape-rendering="crispEdges"><rect x="5" y="1" width="6" height="4" fill="#34443a"/><rect x="6" y="2" width="4" height="2" fill="#a3bd7b"/><rect x="6" y="2" width="4" height="1" fill="#d6e5b1"/><rect x="5" y="27" width="6" height="4" fill="#34443a"/><rect x="6" y="28" width="4" height="2" fill="#a3bd7b"/><rect x="6" y="28" width="4" height="1" fill="#d6e5b1"/><rect x="6" y="5" width="4" height="11" fill="#77543b"/><rect x="7" y="5" width="2" height="10" fill="#b77b43"/><rect x="7" y="6" width="1" height="8" fill="#e8b975"/><rect x="6" y="17" width="4" height="10" fill="#77543b"/><rect x="7" y="18" width="2" height="9" fill="#b77b43"/><rect x="7" y="19" width="1" height="7" fill="#e8b975"/><rect x="5" y="15" width="6" height="3" fill="#7d9861"/><rect x="6" y="16" width="4" height="1" fill="#d6e5b1"/></svg>',
  '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="32" viewBox="0 0 16 32" shape-rendering="crispEdges"><rect x="5" y="1" width="6" height="4" fill="#34443a"/><rect x="6" y="2" width="4" height="2" fill="#a3bd7b"/><rect x="6" y="2" width="4" height="1" fill="#d6e5b1"/><rect x="5" y="27" width="6" height="4" fill="#34443a"/><rect x="6" y="28" width="4" height="2" fill="#a3bd7b"/><rect x="6" y="28" width="4" height="1" fill="#d6e5b1"/><rect x="9" y="5" width="6" height="3" fill="#77543b"/><rect x="10" y="5" width="4" height="1" fill="#e8b975"/><rect x="1" y="24" width="6" height="3" fill="#77543b"/><rect x="2" y="24" width="4" height="1" fill="#e8b975"/></svg>',
];
function rects(svg) {
  return [...svg.matchAll(/<rect ([^>]+)\/>/g)].map((m) =>
    Object.fromEntries([...m[1].matchAll(/([\w-]+)="([^"]+)"/g)].map((x) => [x[1], x[2]])),
  );
}
function paint(svg, rotated = false) {
  const w = rotated ? 32 : 16,
    h = rotated ? 16 : 32,
    p = Array(w * h).fill(null);
  for (const r of rects(svg)) {
    for (let y = +r.y; y < +r.y + +r.height; y++)
      for (let x = +r.x; x < +r.x + +r.width; x++) {
        const a = rotated ? 31 - y : x,
          b = rotated ? x : y;
        assert(a >= 0 && a < w && b >= 0 && b < h);
        p[b * w + a] = r.fill;
      }
  }
  return p;
}
for (const open of [false, true])
  for (const vertical of [false, true])
    test(`B ${open ? "aberta" : "fechada"} ${vertical ? "vertical" : "horizontal"} preserva todos512pixels`, () => {
      const actual = accessoryEdgeIcon({ open, vertical });
      assert.deepEqual(rects(actual), rects(refs[+open]));
      assert.deepEqual(paint(actual, !vertical), paint(refs[+open], !vertical));
      assert(actual.includes(`viewBox="0 0 ${vertical ? "16 32" : "32 16"}"`));
      assert(actual.includes('preserveAspectRatio="xMidYMid meet"'));
      if (!vertical) assert(actual.includes("translate(32 0) rotate(90)"));
    });
test("escopo exato: só render de cancela e proporção transversal", () => {
  const base = "080f0bd";
  const changes = execFileSync("git", ["diff", "--name-only", base, "--", "dist"], {
    encoding: "utf8",
  })
    .trim()
    .split("\n");
  assert.deepEqual(changes.sort(), ["dist/sintonia/accessory-art.mjs", "dist/sintonia/ui.mjs"]);
  const old = execFileSync("git", ["show", base + ":dist/sintonia/accessory-art.mjs"], {
      encoding: "utf8",
    }),
    now = readFileSync("dist/sintonia/accessory-art.mjs", "utf8");
  assert.equal(
    old.split("export function accessoryEdgeIcon")[0],
    now.split("export function accessoryEdgeIcon")[0],
  );
  assert.equal(
    old.slice(old.indexOf("const cache=new Map();")),
    now.slice(now.indexOf("const cache=new Map();")),
  );
  const ui = readFileSync("dist/sintonia/ui.mjs", "utf8"),
    before = execFileSync("git", ["show", base + ":dist/sintonia/ui.mjs"], { encoding: "utf8" });
  assert.equal(
    ui,
    before.replace(
      "vertical?37.5/board.cols:37.5/board.rows",
      "vertical?50/board.cols:50/board.rows",
    ),
  );
});
