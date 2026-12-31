import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
import * as B from "../dist/broto/engine.mjs";
import * as C from "../dist/cerco/engine.mjs";
import { chooseCercoMove } from "../dist/cerco/bot.mjs";
const git = (a) =>
    execFileSync("git", a, { cwd: new URL("..", import.meta.url), encoding: "utf8" }),
  base = "2a236d9eec01eda9dc09d5f022a3e1dcab7b40ea",
  tmp = mkdtempSync(join(tmpdir(), "maps-legacy-"));
for (const game of ["broto", "cerco"])
  writeFileSync(join(tmp, game + ".mjs"), git(["show", base + ":dist/" + game + "/engine.mjs"]));
const oldB = await import(pathToFileURL(join(tmp, "broto.mjs"))),
  oldC = await import(pathToFileURL(join(tmp, "cerco.mjs")));
rmSync(tmp, { recursive: true });
let seed = 1400;
const rand = (n) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed % n;
  },
  plain = (s) => {
    const n = structuredClone(s);
    delete n.mapId;
    delete n.mapVersion;
    return n;
  };
function legalCerco(s, map) {
  return s.board.flatMap((p, from) =>
    p === s.player
      ? s.board.flatMap((value, to) =>
          value === null &&
          Math.abs(Math.floor(from / map.cols) - Math.floor(to / map.cols)) +
            Math.abs((from % map.cols) - (to % map.cols)) ===
            1
            ? [{ from, to }]
            : [],
        )
      : [],
  );
}
function rayBroto(s, cell, map) {
  const board = structuredClone(s.board),
    owner = s.player;
  board[cell] = { owner, h: false, v: false };
  const receivers = [];
  for (const [dr, dc, axis] of [
    [-1, 0, "v"],
    [1, 0, "v"],
    [0, -1, "h"],
    [0, 1, "h"],
  ]) {
    let r = Math.floor(cell / map.cols) + dr,
      c = (cell % map.cols) + dc;
    while (r >= 0 && r < map.rows && c >= 0 && c < map.cols) {
      const target = r * map.cols + c,
        piece = board[target];
      if (piece === "wall" || piece === "outside") break;
      if (piece !== null) {
        receivers.push({ cell: target, axis, owner: piece.owner });
        break;
      }
      r += dr;
      c += dc;
    }
  }
  for (const hit of receivers) board[hit.cell][hit.axis] = true;
  const points = [0, 0];
  for (const hit of receivers)
    if (board[hit.cell].h && board[hit.cell].v) {
      points[board[hit.cell].owner]++;
      board[hit.cell] = null;
    }
  return { board, points, receivers };
}
test("classic transitions and old restored schema match pre-map engines exactly", () => {
  for (let trial = 0; trial < 40; trial++) {
    let c = C.createCerco(trial % 2),
      oc = oldC.createCerco(trial % 2);
    while (!oc.over) {
      const moves = oldC.legalCercoMoves(oc),
        m = moves[rand(moves.length)];
      c = C.applyCercoMove(c, m).state;
      oc = oldC.applyCercoMove(oc, m).state;
      assert.deepEqual(plain(c), oc);
      assert.deepEqual(C.restoreCerco(oc), oc);
      assert.deepEqual(
        C.applyCercoMove(oldC.createCerco(), { from: 0, to: 5 }),
        oldC.applyCercoMove(oldC.createCerco(), { from: 0, to: 5 }),
      );
    }
    let b = B.createBroto(trial % 2),
      ob = oldB.createBroto(trial % 2);
    for (let round = 1; round <= 2; round++) {
      while (!ob.roundOver) {
        const moves = oldB.legalBrotoMoves(ob),
          m = moves[rand(moves.length)];
        b = B.applyBrotoMove(b, m).state;
        ob = oldB.applyBrotoMove(ob, m).state;
        assert.deepEqual(plain(b), ob);
        assert.deepEqual(B.restoreBroto(ob), ob);
      }
      if (round === 1) {
        b = B.nextBrotoRound(b);
        ob = oldB.nextBrotoRound(ob);
      }
    }
  }
});
test("seven CERCO maps conserve barriers and pieces, independent legal oracle and complete playable duels", () => {
  assert.equal(C.CERCO_MAPS.length, 7);
  for (const map of C.CERCO_MAPS) {
    assert(map.rows <= 5 && map.cols <= 5);
    for (let trial = 0; trial < 30; trial++) {
      let s = C.createCerco(trial % 2, map.id);
      assert(C.legalCercoMoves(s).length);
      while (!s.over) {
        const expected = legalCerco(s, map);
        assert.deepEqual(
          C.legalCercoMoves(s).map(JSON.stringify).sort(),
          expected.map(JSON.stringify).sort(),
        );
        const m = expected[rand(expected.length)],
          raw = JSON.stringify(s),
          r = C.previewCercoMove(s, m);
        assert.equal(JSON.stringify(s), raw);
        s = C.applyCercoMove(s, m).state;
        assert.deepEqual(s, r.state);
        for (const i of map.walls) assert.equal(s.board[i], "wall");
        for (const i of map.outside) assert.equal(s.board[i], "outside");
        assert.equal(s.board.filter((x) => x === 0).length, 3);
        assert.equal(s.board.filter((x) => x === 1).length, 3);
        assert(s.turn <= map.maxMoves);
        assert(C.restoreCerco(s));
      }
      assert.equal(legalCerco(s, map).length, 0);
      assert.equal(C.resetCerco(s).mapId, map.id);
      assert.equal(C.rematchCerco(s).mapId, map.id);
      assert.deepEqual(C.redoCerco(C.undoCerco(s)), s);
    }
    const initial = C.createCerco(0, map.id),
      bot = chooseCercoMove(initial, { difficulty: "intermediate", nodeBudget: 512 });
    assert(C.legalCercoMoves(initial).some((m) => JSON.stringify(m) === JSON.stringify(bot.move)));
  }
});
test("seven BROTO maps respect snapshot rays, natural wall stopping, 16 moves per round and map retention", () => {
  assert.equal(B.BROTO_MAPS.length, 7);
  for (const map of B.BROTO_MAPS) {
    assert(map.rows <= 5 && map.cols <= 5);
    for (let trial = 0; trial < 20; trial++) {
      let s = B.createBroto(trial % 2, map.id);
      for (let round = 1; round <= 2; round++) {
        while (!s.roundOver) {
          const legal = B.legalBrotoMoves(s);
          assert(legal.length);
          const cell = legal[rand(legal.length)],
            expected = rayBroto(s, cell, map),
            raw = JSON.stringify(s),
            r = B.previewBrotoMove(s, cell);
          assert.equal(JSON.stringify(s), raw);
          assert.deepEqual(r.state.board, expected.board);
          assert.deepEqual(r.events.points, expected.points);
          assert.deepEqual(
            r.events.receivers.map(({ cell, axis, owner }) => ({ cell, axis, owner })),
            expected.receivers,
          );
          s = B.applyBrotoMove(s, cell).state;
          for (const i of map.walls) assert.equal(s.board[i], "wall");
          for (const i of map.outside) assert.equal(s.board[i], "outside");
          assert(B.restoreBroto(s));
        }
        assert.equal(s.turn, 16);
        assert.equal(B.resetBrotoRound(s).mapId, map.id);
        if (round === 1) {
          s = B.nextBrotoRound(s);
          assert.equal(s.mapId, map.id);
        }
      }
      assert(s.duelOver);
      assert.equal(B.rematchBroto(s).mapId, map.id);
    }
  }
});
test("unknown maps or map versions fail closed without accepting a forged board", () => {
  for (const [api, name] of [
    [B, "Broto"],
    [C, "Cerco"],
  ]) {
    assert.throws(() => api["create" + name](0, "unknown"));
    const s = api["create" + name]();
    for (const patch of [
      { mapId: "unknown" },
      { mapVersion: 999 },
      { mapId: "lago", mapVersion: 999 },
    ])
      assert.equal(api["restore" + name]({ ...structuredClone(s), ...patch }), null);
  }
});
test("eleven other games, shared platform, fauna and assets stay byte-identical", () => {
  const allowed = new Set([
    "dist/broto/engine.mjs",
    "dist/broto/ui.mjs",
    "dist/broto/ui.css",
    "dist/cerco/engine.mjs",
    "dist/cerco/ui.mjs",
    "dist/cerco/ui.css",
    "dist/cerco/bot.mjs",
  ]);
  let count = 0;
  for (const entry of git(["ls-tree", "-r", base, "--", "dist"]).trim().split("\n")) {
    const [meta, path] = entry.split("\t");
    if (allowed.has(path)) continue;
    assert.equal(
      git(["hash-object", "--", path]).trim(),
      ["dist/vertice/ui.mjs", "dist/vertice/ui.css"].includes(path)
        ? git(["rev-parse", "eedcbe2583d9151098ba26fde193d52147f00591:" + path]).trim()
        : meta.split(" ")[2],
      path,
    );
    count++;
  }
  assert(count > 100);
});
test("walls and outside never accept planting/movement and partial identity is rejected", () => {
  for (const map of B.BROTO_MAPS) {
    const s = B.createBroto(0, map.id),
      before = JSON.stringify(s);
    for (const c of [...map.walls, ...map.outside]) assert.throws(() => B.applyBrotoMove(s, c));
    assert.equal(JSON.stringify(s), before);
    for (const field of ["mapId", "mapVersion"]) {
      const bad = structuredClone(s);
      delete bad[field];
      assert.equal(B.restoreBroto(bad), null);
    }
  }
  for (const map of C.CERCO_MAPS) {
    const s = C.createCerco(0, map.id),
      before = JSON.stringify(s);
    for (const to of [...map.walls, ...map.outside])
      for (const from of map.starts[0]) assert.throws(() => C.applyCercoMove(s, { from, to }));
    assert.equal(JSON.stringify(s), before);
    for (const field of ["mapId", "mapVersion"]) {
      const bad = structuredClone(s);
      delete bad[field];
      assert.equal(C.restoreCerco(bad), null);
    }
  }
});

test("CERCO preview coordinates resolve the selected map in choose scope", () => {
  const source = readFileSync(new URL("../dist/cerco/ui.mjs", import.meta.url), "utf8"),
    choose = source.slice(
      source.indexOf("function choose(cell)"),
      source.indexOf("function cancelPreview"),
    );
  assert(choose.includes("const map=getCercoMap(state)"));
});
