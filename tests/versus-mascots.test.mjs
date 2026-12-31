import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  DEFAULT_MASCOTS,
  MASCOT_IDS,
  normalizeMascots,
  mascotIcon,
  mascotOptions,
} from "../dist/versus-mascots.mjs";
import { VERSUS_FRONT_CROPS } from "../dist/versus-mascot-art.mjs";
import { FAUNA_ART, FAUNA_ASSETS } from "../dist/fauna-art.mjs";
import { createTrama, applyTramaMove, restoreTrama } from "../dist/trama/engine.mjs";
import { createVertice, applyVerticeMove, restoreVertice } from "../dist/vertice/engine.mjs";
test("15 exact CERCO front assets, distinct catalog IDs, same-animal selections permitted", () => {
  assert.equal(MASCOT_IDS.length, 15);
  assert.equal(new Set(MASCOT_IDS).size, 15);
  assert.deepEqual(
    MASCOT_IDS,
    FAUNA_ART.map((a) => a.id),
  );
  for (const id of MASCOT_IDS) {
    assert.deepEqual(normalizeMascots([id, id]), [id, id]);
    const svg = mascotIcon(id),
      art = FAUNA_ART.find((a) => a.id === id);
    assert(svg.includes(`viewBox="${VERSUS_FRONT_CROPS[id].join(" ")}"`));
    assert(svg.includes(`href="${FAUNA_ASSETS.front.url}"`));
    assert(svg.includes('aria-hidden="true"'));
    assert.equal((mascotOptions(id).match(/<option /g) || []).length, 15);
    assert.equal((mascotOptions(id).match(/ selected/g) || []).length, 1);
  }
});
test("legacy missing choices defaults without mutation; explicit invalid configs reject", () => {
  const a = normalizeMascots(undefined);
  assert.deepEqual(a, DEFAULT_MASCOTS);
  a[0] = "fake";
  assert.notDeepEqual(a, DEFAULT_MASCOTS);
  for (const invalid of [
    null,
    [],
    ["capivara"],
    ["capivara", "fake"],
    ["capivara", "onca", "mico"],
    {},
    "capivara",
  ])
    assert.equal(normalizeMascots(invalid), null);
  assert.throws(() => mascotIcon("fake"));
});
test("all 225 cosmetic pairs preserve both engine histories and results exactly", () => {
  const trama = [2, 30, 8, 32, 13, 34, 15, 35, 20, 31, 14],
    vertice = [
      [1, 2],
      [5, 4],
      [0, 1],
      [7, 6],
      [3, 0],
    ];
  let t = createTrama(),
    v = createVertice();
  for (const c of trama) t = applyTramaMove(t, c).state;
  for (const [from, to] of vertice) v = applyVerticeMove(v, { from, to }).state;
  for (const a of MASCOT_IDS)
    for (const b of MASCOT_IDS) {
      const recordT = {
          config: { mode: "local", difficulty: "intermediate", mascots: [a, b] },
          state: t,
        },
        recordV = {
          config: { mode: "local", difficulty: "intermediate", mascots: [a, b] },
          state: v,
        };
      assert.deepEqual(restoreTrama(recordT.state), t);
      assert.deepEqual(restoreVertice(recordV.state), v);
      assert.equal(t.winner, 0);
      assert.equal(v.winner, 1);
    }
  for (const [s, restore] of [
    [t, restoreTrama],
    [v, restoreVertice],
  ]) {
    const old = { config: { mode: "local", difficulty: "intermediate" }, state: s },
      before = JSON.stringify(old.state);
    old.config.mascots = normalizeMascots(old.config.mascots);
    assert.equal(JSON.stringify(old.state), before);
    assert.deepEqual(restore(old.state), s);
  }
});
test("both UIs keep configuration cosmetic and guard invalid saves", () => {
  for (const game of ["trama", "vertice"]) {
    const ui = readFileSync(new URL(`../dist/${game}/ui.mjs`, import.meta.url), "utf8");
    assert(ui.includes("from '../versus-mascots.mjs'"));
    assert(ui.includes("normalizeMascots(raw.config.mascots)"));
    assert(ui.includes("normalizeMascots(c.mascots)!==null"));
    assert(ui.includes("mascotOptions(config.mascots[p])"));
    assert(ui.includes("if(!state||invalidSave)return"));
    assert(!ui.includes("ANIMAL_SPRITES"));
  }
  const v = readFileSync(new URL("../dist/vertice/ui.mjs", import.meta.url), "utf8");
  const empty = v.slice(v.indexOf("function pointMarkup"), v.indexOf("const retryIcon"));
  assert(!/mascotIcon|vs-mascot/.test(empty));
});
import { execFileSync } from "node:child_process";
test("every existing dist file outside the two approved crop renderer delegations remains exact to map-card release", () => {
  const baseline = "f9e317f9c3d15b2a12beb9641af571255d616bc6",
    allowed = new Set(["dist/cerco/ui.mjs", "dist/versus-mascots.mjs"]),
    git = (args) => execFileSync("git", args, { encoding: "utf8" });
  let count = 0;
  for (const line of git(["ls-tree", "-r", baseline, "--", "dist"]).trim().split("\n")) {
    const [meta, path] = line.split("\t");
    if (allowed.has(path)) continue;
    assert.equal(git(["hash-object", "--", path]).trim(), meta.split(" ")[2], path);
    count++;
  }
  assert(count > 100);
});
test("both mascot SVG viewports clip their sheet without clipping point hit areas", () => {
  for (const game of ["trama", "vertice"]) {
    const css = readFileSync(new URL(`../dist/${game}/ui.css`, import.meta.url), "utf8");
    assert.match(
      css,
      game === "trama"
        ? /#trama \.tr-piece>\.vs-mascot\{[^}]*overflow:hidden/
        : /#vertice \.ve-piece \.vs-mascot\{[^}]*overflow:hidden/,
    );
  }
});
