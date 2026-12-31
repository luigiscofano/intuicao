import test from "node:test";
import assert from "node:assert/strict";
import {
  createVertice,
  deriveControl,
  legalVerticeMoves,
  applyVerticeMove,
  previewVerticeMove,
  restoreVertice,
  undoVertice,
  redoVertice,
  undoVerticeToHuman,
  redoVerticeToHuman,
  verticePositionKey,
  resetVertice,
  rematchVertice,
  VERTICE_EDGES,
} from "../dist/vertice/engine.mjs";
const neighbors = (c) =>
  Array.from({ length: 9 }, (_, i) => i).filter(
    (i) => Math.abs(Math.floor(c / 3) - Math.floor(i / 3)) + Math.abs((c % 3) - (i % 3)) === 1,
  );
function oracle(board) {
  const supports = board.map((_, i) =>
      [0, 1].map((p) => neighbors(i).filter((j) => board[j] === p)),
    ),
    influence = supports.map((a) => a.map((b) => b.length)),
    scores = [0, 0];
  const control = board.map((p, i) => {
    if (p !== null) return "occupied";
    const [a, b] = influence[i];
    if (a > 1 && b > 1) return "disputed";
    if (a > 1) {
      scores[0]++;
      return 0;
    }
    if (b > 1) {
      scores[1]++;
      return 1;
    }
    return "neutral";
  });
  return { supports, influence, scores, control };
}
const legal = (s, p = s.player) =>
    s.board.flatMap((v, from) =>
      v === p
        ? neighbors(from)
            .filter((to) => s.board[to] === null)
            .map((to) => ({ from, to }))
        : [],
    ),
  key = (m) => `${m.from}:${m.to}`;
const boards = [];
for (let mask = 0; mask < 19683; mask++) {
  let v = mask,
    b = [];
  for (let i = 0; i < 9; i++) {
    b.push([null, 0, 1][v % 3]);
    v = Math.floor(v / 3);
  }
  if (b.filter((x) => x === 0).length === 3 && b.filter((x) => x === 1).length === 3)
    boards.push(b);
}
let seed = 731;
const rand = (n) => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed % n;
};
const sequence = [
  { from: 1, to: 2 },
  { from: 5, to: 4 },
  { from: 0, to: 1 },
  { from: 7, to: 6 },
  { from: 3, to: 0 },
];
test("all 1680 valid occupancies match independent orthogonal-neighbor control oracle", () => {
  assert.equal(boards.length, 1680);
  for (const board of boards) {
    const expected = oracle(board),
      actual = deriveControl(board);
    for (const k of ["scores", "control", "influence"]) assert.deepEqual(actual[k], expected[k]);
    for (let i = 0; i < 9; i++)
      for (let p = 0; p < 2; p++)
        assert.deepEqual([...actual.supports[i][p]].sort(), expected.supports[i][p].sort());
    for (const player of [0, 1])
      assert.deepEqual(
        legalVerticeMoves({ board, player, over: false }).map(key).sort(),
        legal({ board, player }).map(key).sort(),
      );
  }
});
test("opening exact, twelve segments, initial dispute and no one-move win", () => {
  const s = createVertice();
  assert.deepEqual(s.board, [0, 0, null, 0, null, 1, null, 1, 1]);
  assert.equal(VERTICE_EDGES.length, 12);
  assert.deepEqual(s.scores, [0, 0]);
  assert.equal(s.control[4], "disputed");
  assert.equal(s.control[2], "neutral");
  assert.equal(s.control[6], "neutral");
  assert.deepEqual(s.occurrences, { [verticePositionKey(s)]: 1 });
  for (const starter of [0, 1])
    for (const m of legal(createVertice(starter)))
      assert.equal(applyVerticeMove(createVertice(starter), m).state.over, false);
  assert.notEqual(verticePositionKey(s), verticePositionKey({ ...s, player: 1 }));
});
test("illegal diagonal, jump, occupied, distant and foreign moves reject immutably", () => {
  const s = createVertice(),
    before = JSON.stringify(s);
  for (const m of [
    { from: 0, to: 4 },
    { from: 0, to: 6 },
    { from: 0, to: 1 },
    { from: 1, to: 9 },
    { from: -1, to: 2 },
    { from: 5, to: 4 },
  ])
    assert.throws(() => applyVerticeMove(s, m));
  assert.equal(JSON.stringify(s), before);
});
test("straight and L support count once; occupied never counts; controlled or disputed points accept movement", () => {
  const win = [0, null, 0, null, 0, null, 1, 1, 1];
  assert.deepEqual(deriveControl(win).scores, [3, 0]);
  assert.equal(deriveControl(win).control[3], 0);
  const three = [null, 0, null, 0, null, 0, 1, 1, 1];
  assert.equal(deriveControl(three).influence[4][0], 3);
  assert.equal(deriveControl(three).control[4], 0);
  assert.equal(deriveControl(three).control[1], "occupied");
  let checked = 0;
  for (const board of boards) {
    const a = deriveControl(board),
      s = { ...createVertice(), board, ...a };
    for (const m of legal(s))
      if (a.control[m.to] === 0 || a.control[m.to] === 1 || a.control[m.to] === "disputed") {
        const n = applyVerticeMove(s, m).state;
        assert.equal(n.control[m.to], "occupied");
        assert.deepEqual(n.scores, oracle(n.board).scores);
        checked++;
      }
  }
  assert(checked > 100);
});
test("required five-move replay awards Q victory during P move; preview never commits", () => {
  let s = createVertice();
  const scores = [
    [1, 1],
    [1, 1],
    [1, 1],
    [1, 2],
    [0, 3],
  ];
  for (let i = 0; i < 5; i++) {
    const before = JSON.stringify(s),
      r = previewVerticeMove(s, sequence[i]);
    assert.equal(JSON.stringify(s), before);
    assert.deepEqual(r, applyVerticeMove(s, sequence[i]));
    s = r.state;
    assert.deepEqual(s.scores, scores[i]);
  }
  assert.equal(s.winner, 1);
  assert.equal(s.reason, "control");
  assert(restoreVertice(s));
  assert.deepEqual(resetVertice(s), createVertice());
  assert.deepEqual(rematchVertice(s), createVertice(1));
});
const samples = [];
test("500 full independent replays verify both scores, outcome precedence, conservation and occurrences", () => {
  for (let game = 0; game < 500; game++) {
    let s = createVertice(game % 2);
    while (!s.over) {
      const moves = legal(s),
        m = moves[rand(moves.length)],
        board = [...s.board];
      board[m.from] = null;
      board[m.to] = s.player;
      const a = oracle(board),
        nextPlayer = 1 - s.player,
        turn = s.turn + 1,
        pk = board.map((v) => (v === null ? "." : v)).join("") + ":" + nextPlayer;
      let winner = a.scores.includes(3) ? a.scores.indexOf(3) : null,
        reason = winner !== null ? "control" : null;
      if (winner === null && !legal({ board, player: nextPlayer }).length) {
        winner = "draw";
        reason = "blocked";
      }
      if (winner === null && (s.occurrences[pk] || 0) + 1 >= 3) {
        winner = "draw";
        reason = "repetition";
      }
      if (winner === null && turn >= 60) {
        winner = "draw";
        reason = "limit";
      }
      const n = applyVerticeMove(s, m).state;
      assert.deepEqual(n.scores, a.scores);
      assert.deepEqual(n.control, a.control);
      assert.equal(n.winner, winner);
      assert.equal(n.reason, reason);
      assert.equal(n.over, winner !== null);
      assert.equal(n.board.filter((v) => v === null).length, 3);
      assert.equal(n.board.filter((v) => v === 0).length, 3);
      assert.equal(n.board.filter((v) => v === 1).length, 3);
      if (samples.length < 2000) samples.push(s);
      s = n;
    }
    assert(s.turn <= 60);
    assert(restoreVertice(s));
  }
});
test("third occurrence, 60-ply and blocking draws; victory has precedence on ply 60", () => {
  let s = createVertice();
  const cycle = [
    { from: 1, to: 2 },
    { from: 7, to: 6 },
    { from: 2, to: 1 },
    { from: 6, to: 7 },
  ];
  for (let i = 0; i < 8; i++) s = applyVerticeMove(s, cycle[i % 4]).state;
  assert.equal(s.reason, "repetition");
  assert.equal(s.occurrences[verticePositionKey(s)], 3);
  assert.equal(s.turn, 8);
  const board = [0, 0, 0, 1, 1, null, null, null, 1],
    fixture = { ...createVertice(1), board, ...deriveControl(board) };
  const blocked = applyVerticeMove(fixture, { from: 8, to: 5 }).state;
  assert.equal(blocked.reason, "blocked");
  assert.equal(blocked.winner, "draw");
  const limited = applyVerticeMove({ ...createVertice(), turn: 59 }, sequence[0]).state;
  assert.equal(limited.reason, "limit");
  let before = createVertice();
  for (const m of sequence.slice(0, 4)) before = applyVerticeMove(before, m).state;
  const winner = applyVerticeMove({ ...before, turn: 59 }, sequence[4]).state;
  assert.equal(winner.reason, "control");
  assert.equal(winner.winner, 1);
});
test("undo/redo strict replay restores repetition and rejects forged derived/history fields", () => {
  let s = createVertice();
  for (const m of sequence) s = applyVerticeMove(s, m).state;
  const u = undoVertice(s);
  assert.deepEqual(redoVertice(restoreVertice(u)), s);
  for (const field of [
    "turn",
    "winner",
    "scores",
    "control",
    "influence",
    "supports",
    "occurrences",
    "history",
  ]) {
    const bad = structuredClone(s);
    if (field === "turn") bad.turn++;
    else if (field === "winner") bad.winner = 0;
    else if (field === "occurrences") bad.occurrences = {};
    else bad[field] = [];
    assert.equal(restoreVertice(bad), null, field);
  }
  for (const starter of [0, 1]) {
    let s = createVertice(starter);
    for (let i = 0; i < (starter ? 3 : 2); i++) s = applyVerticeMove(s, legal(s)[0]).state;
    const undo = undoVerticeToHuman(s);
    assert.equal(undo.player, 0);
    assert.deepEqual(redoVerticeToHuman(undo), s);
  }
});
import { chooseVerticeMove, chooseVerticeMoveAsync } from "../dist/vertice/bot.mjs";
test("intermediate bot chooses legal immediate wins and avoids giving rival victory whenever safe", () => {
  let immediate = 0,
    avoidable = 0;
  for (const s of samples.slice(0, 600)) {
    const choices = legal(s),
      wins = choices.filter((m) => {
        const n = applyVerticeMove(s, m).state;
        return n.over && n.winner === s.player;
      }),
      safe = choices.filter((m) => {
        const n = applyVerticeMove(s, m).state;
        if (n.over) return n.winner === "draw" || n.winner === s.player;
        return !legal(n).some((r) => {
          const a = applyVerticeMove(n, r).state;
          return a.over && a.winner === n.player;
        });
      });
    if (!wins.length && (!safe.length || safe.length === choices.length)) continue;
    const r = chooseVerticeMove(s, { difficulty: "intermediate", nodeBudget: 512 });
    assert(choices.some((m) => key(m) === key(r.move)));
    assert(r.nodes <= r.nodeBudget);
    if (wins.length) {
      assert(wins.some((m) => key(m) === key(r.move)));
      immediate++;
    } else {
      assert(safe.some((m) => key(m) === key(r.move)));
      avoidable++;
    }
  }
  assert(immediate > 0);
  assert(avoidable > 0);
});
test("async search aborts and observes bounded legal result", async () => {
  const c = new AbortController(),
    task = chooseVerticeMoveAsync(createVertice(), {
      difficulty: "strong",
      nodeBudget: 12000,
      signal: c.signal,
    });
  c.abort();
  await assert.rejects(task, { name: "AbortError" });
  const r = await chooseVerticeMoveAsync(createVertice(), {
    difficulty: "strong",
    nodeBudget: 512,
  });
  assert(r.nodes <= 512);
  assert(legal(createVertice()).some((m) => key(m) === key(r.move)));
});

test("reachable blockade and full 60-ply replay restore exactly", () => {
  const cases = [
    {
      "starter": 0,
      "moves": [
        { "from": 1, "to": 4 },
        { "from": 5, "to": 2 },
        { "from": 0, "to": 1 },
        { "from": 8, "to": 5 },
        { "from": 3, "to": 6 },
        { "from": 7, "to": 8 },
        { "from": 6, "to": 7 },
      ],
      "reason": "blocked",
    },
    {
      "starter": 0,
      "moves": [
        { "from": 3, "to": 6 },
        { "from": 5, "to": 2 },
        { "from": 0, "to": 3 },
        { "from": 2, "to": 5 },
        { "from": 3, "to": 0 },
        { "from": 5, "to": 4 },
        { "from": 0, "to": 3 },
        { "from": 8, "to": 5 },
        { "from": 3, "to": 0 },
        { "from": 5, "to": 2 },
        { "from": 0, "to": 3 },
        { "from": 4, "to": 5 },
        { "from": 3, "to": 0 },
        { "from": 5, "to": 4 },
        { "from": 0, "to": 3 },
        { "from": 4, "to": 5 },
        { "from": 3, "to": 0 },
        { "from": 5, "to": 8 },
        { "from": 0, "to": 3 },
        { "from": 7, "to": 4 },
        { "from": 3, "to": 0 },
        { "from": 4, "to": 3 },
        { "from": 1, "to": 4 },
        { "from": 8, "to": 7 },
        { "from": 4, "to": 1 },
        { "from": 7, "to": 8 },
        { "from": 1, "to": 4 },
        { "from": 8, "to": 7 },
        { "from": 4, "to": 1 },
        { "from": 7, "to": 4 },
        { "from": 6, "to": 7 },
        { "from": 3, "to": 6 },
        { "from": 0, "to": 3 },
        { "from": 4, "to": 5 },
        { "from": 1, "to": 4 },
        { "from": 5, "to": 8 },
        { "from": 3, "to": 0 },
        { "from": 2, "to": 1 },
        { "from": 4, "to": 3 },
        { "from": 8, "to": 5 },
        { "from": 7, "to": 8 },
        { "from": 5, "to": 2 },
        { "from": 8, "to": 5 },
        { "from": 6, "to": 7 },
        { "from": 5, "to": 8 },
        { "from": 2, "to": 5 },
        { "from": 3, "to": 6 },
        { "from": 5, "to": 2 },
        { "from": 0, "to": 3 },
        { "from": 1, "to": 0 },
        { "from": 3, "to": 4 },
        { "from": 2, "to": 1 },
        { "from": 6, "to": 3 },
        { "from": 7, "to": 6 },
        { "from": 4, "to": 7 },
        { "from": 1, "to": 2 },
        { "from": 3, "to": 4 },
        { "from": 6, "to": 3 },
        { "from": 4, "to": 1 },
        { "from": 3, "to": 4 },
      ],
      "reason": "limit",
    },
  ];
  for (const c of cases) {
    let s = createVertice(c.starter);
    for (const m of c.moves) s = applyVerticeMove(s, m).state;
    assert.equal(s.reason, c.reason);
    assert.deepEqual(restoreVertice(JSON.stringify(s)), s);
    const before = undoVertice(s);
    assert(!before.over);
    assert.deepEqual(redoVertice(before), s);
  }
});
import { createVerticeSearch } from "../dist/vertice/service.mjs";
import { readFileSync } from "node:fs";
test("stale worker callback cannot terminate replacement search", async () => {
  const original = globalThis.Worker,
    workers = [];
  globalThis.Worker = class {
    constructor() {
      this.terminated = false;
      workers.push(this);
    }
    terminate() {
      this.terminated = true;
    }
    postMessage(m) {
      this.request = m;
    }
  };
  try {
    const service = createVerticeSearch(),
      first = service.search(createVertice()),
      abort = assert.rejects(first, { name: "AbortError" }),
      second = service.search(createVertice(1));
    await abort;
    workers[0].onerror();
    assert(!workers[1].terminated);
    workers[1].onmessage({
      data: { id: workers[1].request.id, result: { move: { from: 5, to: 4 } } },
    });
    assert.deepEqual(await second, { move: { from: 5, to: 4 } });
    service.cancel();
  } finally {
    globalThis.Worker = original;
  }
});
test("UI preserves actual scores, empty-point explanation, modes, state guards and restart selector", () => {
  const ui = readFileSync(new URL("../dist/vertice/ui.mjs", import.meta.url), "utf8");
  assert(ui.includes("state.scores[p]"));
  assert(ui.includes("preview?.state||state"));
  assert(ui.includes("addEventListener('focusin'"));
  assert(ui.includes("visible.supports[inspection]"));
  assert(!/ANIMAL_SPRITES|Time Verde|Time Amarelo|vertive/.test(ui));
  assert(ui.includes("#restart-vertice-description"));
  assert(ui.includes("if(!state||invalidSave)return"));
  assert(ui.includes("token!==revision||id!==matchId||state!==origin"));
  assert(ui.includes("config.mode==='competitive'&&!state.over"));
  assert(ui.includes("config.mode==='training'"));
  assert(ui.includes("celebrate&&!draw&&!reduced"));
});
test("tutorial fixtures demonstrate exactly two straight and perpendicular supports before disputed opening", () => {
  const ui = readFileSync(new URL("../dist/vertice/ui.mjs", import.meta.url), "utf8"),
    match = ui.match(/const boards=(\[\[.*?\]\]),opening=createVertice\(\)/);
  assert(match, "tutorial arrays inspectable");
  const boards = JSON.parse(match[1]);
  for (const b of boards) {
    assert.equal(b.filter((v) => v === 0).length, 3);
    assert.equal(b.filter((v) => v === 1).length, 3);
    assert.equal(deriveControl(b).control[4], 0);
    assert.deepEqual(deriveControl(b).influence[4], [2, 0]);
  }
  const straight = deriveControl(boards[0]).supports[4][0],
    curve = deriveControl(boards[1]).supports[4][0];
  assert.equal(straight[0] + straight[1], 8);
  assert.notEqual(curve[0] + curve[1], 8);
});
