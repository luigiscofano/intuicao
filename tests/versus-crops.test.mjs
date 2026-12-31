import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { FAUNA_ART, FAUNA_ASSETS } from "../dist/fauna-art.mjs";
import { VERSUS_FRONT_CROPS, versusFrontIcon } from "../dist/versus-mascot-art.mjs";
import { mascotIcon } from "../dist/versus-mascots.mjs";
const root = new URL("..", import.meta.url),
  git = (a) => execFileSync("git", a, { cwd: root, encoding: "utf8" });
const BASELINE = "f9e317f9c3d15b2a12beb9641af571255d616bc6";
test("every existing production file except two renderer delegation files is byte-identical", () => {
  const allowed = new Set(["dist/cerco/ui.mjs", "dist/versus-mascots.mjs"]);
  let count = 0;
  for (const line of git(["ls-tree", "-r", BASELINE, "--", "dist"]).trim().split("\n")) {
    const [meta, path] = line.split("\t");
    if (allowed.has(path)) continue;
    assert.equal(git(["hash-object", "--", path]).trim(), meta.split(" ")[2], path);
    count++;
  }
  assert(count > 100);
});
test("15 complete crops inside originals; nested clipping precedes meet letterbox without shared IDs", () => {
  assert.equal(Object.keys(VERSUS_FRONT_CROPS).length, 15);
  for (const a of FAUNA_ART) {
    const [x, y, w, h] = VERSUS_FRONT_CROPS[a.id],
      [ox, oy, ow, oh] = a.front;
    assert(x >= ox && y >= oy && x + w <= ox + ow && y + h <= oy + oh);
    for (const cls of ["vs-mascot", "ce-mascot"]) {
      const svg = versusFrontIcon(a.id, cls);
      assert.equal((svg.match(/<svg/g) || []).length, 2);
      assert(svg.includes(`viewBox="${x} ${y} ${w} ${h}"`));
      assert(svg.includes(`<svg x="${x}" y="${y}" width="${w}" height="${h}" overflow="hidden">`));
      assert(svg.includes(`href="${FAUNA_ASSETS.front.url}" x="${-x}" y="${-y}"`));
      assert(!/\bid=|clipPath|filter|mask|<path/.test(svg));
    }
    assert.equal(mascotIcon(a.id), versusFrontIcon(a.id));
  }
  for (const bad of ["fake", "", null, undefined]) assert.throws(() => versusFrontIcon(bad));
  assert.throws(() => versusFrontIcon("coral", "unsafe"));
});
test("all original nonwhite pixels remain: independent RGB<250 scan rather than green-only threshold", () => {
  const pairs = FAUNA_ART.map((a) => ({ id: a.id, old: a.front, next: VERSUS_FRONT_CROPS[a.id] }));
  const code = `from PIL import Image\nimport json,sys\nim=Image.open(sys.argv[1]).convert('RGB')\nfor a in json.loads(sys.argv[2]):\n ox,oy,ow,oh=a['old'];x,y,w,h=a['next']\n for j in range(oy,oy+oh):\n  for i in range(ox,ox+ow):\n   if min(im.getpixel((i,j)))<250: assert x<=i<x+w and y<=j<y+h,(a['id'],i,j)\nprint('all 15 original nonwhite pixel sets retained')`;
  const result = execFileSync(
    "python",
    [
      "-c",
      code,
      new URL("../dist/platform-assets/fauna-green-original.png", import.meta.url).pathname,
      JSON.stringify(pairs),
    ],
    { encoding: "utf8" },
  );
  assert(result.includes("all 15"));
});
test("CERCO and shared renderer delegate to the same clipping helper", () => {
  const ce = readFileSync(new URL("../dist/cerco/ui.mjs", import.meta.url), "utf8"),
    shared = readFileSync(new URL("../dist/versus-mascots.mjs", import.meta.url), "utf8");
  assert(ce.includes("versusFrontIcon"));
  assert(ce.includes("'ce-mascot'"));
  assert(shared.includes("versusFrontIcon"));
  assert(!shared.includes("<image"));
});
