import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../dist/vertice/engine.mjs";
import { chooseVerticeMove, chooseVerticeMoveAsync } from "../dist/vertice/bot.mjs";
const moves = (pairs) => pairs.map(([from, to]) => ({ from, to })),
  play = (ms, starter = 0) =>
    ms.reduce((s, m) => E.applyVerticeMove(s, m).state, E.createVertice(starter));
const board = (p, q) =>
  Array.from({ length: 9 }, (_, c) => (p.includes(c) ? 0 : q.includes(c) ? 1 : null));
const fixture = (b, player = 0) => ({
  ...E.createVertice(),
  board: b,
  player,
  ...E.deriveControl(b),
});
const BLOCKED = moves([
  [1, 4],
  [5, 2],
  [0, 1],
  [8, 5],
  [3, 6],
  [7, 8],
  [6, 7],
]);
const CYCLE = moves([
  [1, 2],
  [7, 6],
  [2, 1],
  [6, 7],
]);
export const LIMIT_MOVES = moves([
  [7, 6],
  [1, 2],
  [5, 4],
  [2, 1],
  [4, 5],
  [1, 4],
  [6, 7],
  [4, 1],
  [5, 4],
  [1, 2],
  [4, 5],
  [3, 4],
  [7, 6],
  [2, 1],
  [6, 3],
  [1, 2],
  [8, 7],
  [0, 1],
  [3, 0],
  [4, 3],
  [7, 8],
  [3, 4],
  [8, 7],
  [4, 3],
  [5, 8],
  [3, 6],
  [8, 5],
  [1, 4],
  [0, 1],
  [4, 3],
  [5, 4],
  [2, 5],
  [1, 2],
  [3, 0],
  [4, 1],
  [0, 3],
  [7, 8],
  [5, 4],
  [2, 5],
  [3, 0],
  [8, 7],
  [0, 3],
  [5, 8],
  [3, 0],
  [8, 5],
  [0, 3],
  [1, 0],
  [4, 1],
  [5, 8],
  [1, 4],
  [8, 5],
  [4, 1],
  [5, 8],
  [1, 4],
  [0, 1],
  [3, 0],
  [1, 2],
  [4, 1],
  [2, 5],
  [0, 3],
]);
test("01/02 — abertura exata,12arestas,centrodisputado,zero pontos,nenhuma vitória imediata", () => {
  const s = E.createVertice();
  assert.deepEqual(s.board, [0, 0, null, 0, null, 1, null, 1, 1]);
  assert.equal(E.VERTICE_EDGES.length, 12);
  assert.equal(s.control[4], "disputed");
  assert.equal(s.control[2], "neutral");
  assert.equal(s.control[6], "neutral");
  assert.deepEqual(s.scores, [0, 0]);
  assert.equal(s.occurrences[E.verticePositionKey(s)], 1);
  for (const p of [0, 1])
    for (const m of E.legalVerticeMoves(s, p))
      assert(!E.applyVerticeMove(E.createVertice(p), m).state.over);
});
test("03 — movimentos ilegais e guards não alteram estado", () => {
  const s = E.createVertice(),
    raw = E.serializeVertice(s);
  for (const m of [
    { from: 0, to: 4 },
    { from: 0, to: 2 },
    { from: 0, to: 1 },
    { from: 0, to: -1 },
    { from: 5, to: 4 },
    { from: 2, to: 1 },
  ])
    assert.throws(() => E.applyVerticeMove(s, m));
  assert.throws(() => E.applyVerticeMove(s, { from: 1, to: 2 }, { expectedTurn: 2 }));
  assert.equal(E.serializeVertice(s), raw);
});
test("04 — apoios retos e perpendiculares; só vizinhos imediatos", () => {
  for (const b of [board([0, 1, 7], [2, 6, 8]), board([1, 3, 8], [0, 2, 6])]) {
    const a = E.deriveControl(b);
    assert.equal(a.control[4], 0);
    assert.equal(a.influence[4][0], 2);
  }
  const a = E.deriveControl(board([0, 1, 8], [2, 6, 7]));
  assert.equal(a.control[4], "neutral");
  assert.equal(a.influence[4][0], 1);
});
test("05/06 — disputa zero,ocupados zero,três apoios contam sóum ponto", () => {
  const s = E.createVertice();
  assert.deepEqual(s.influence[4], [2, 2]);
  assert.deepEqual(s.scores, [0, 0]);
  assert.equal(s.control[0], "occupied");
  const a = E.deriveControl(board([1, 3, 5], [0, 6, 8]));
  assert.equal(a.control[4], 0);
  assert.equal(a.influence[4][0], 3);
  assert.equal(a.control.filter((c) => c === 0).length, a.scores[0]);
});
test("07/08 — entrar em controlado/disputado é legal e recalculaamboslados", () => {
  const s = E.createVertice(),
    a = E.applyVerticeMove(s, { from: 1, to: 4 }).state;
  assert.equal(a.control[4], "occupied");
  assert.equal(a.board[1], null);
  const b = play(E.VERTICE_WIN_EXAMPLE.slice(0, 4));
  const c = E.applyVerticeMove(b, E.VERTICE_WIN_EXAMPLE[4]).state;
  assert.deepEqual(b.scores, [1, 2]);
  assert.deepEqual(c.scores, [0, 3]);
});
test("09/10 — posição vencedora emL e cinco lances exatos; adversário vence", () => {
  assert.deepEqual(E.deriveControl(board([0, 2, 4], [6, 7, 8])).scores, [3, 0]);
  let s = E.createVertice();
  const counts = [
    [1, 1],
    [1, 1],
    [1, 1],
    [1, 2],
    [0, 3],
  ];
  E.VERTICE_WIN_EXAMPLE.forEach((m, i) => {
    const owner = s.player;
    s = E.applyVerticeMove(s, m).state;
    assert.deepEqual(s.scores, counts[i]);
    if (i === 4) {
      assert.equal(owner, 0);
      assert.equal(s.winner, 1);
      assert.equal(s.reason, "control");
    }
  });
  assert(E.restoreVertice(s));
});
test("11 — terceiraocorrência real incluiinicial; turno faz partechave", () => {
  const start = E.createVertice(),
    twice = play(CYCLE),
    third = play([...CYCLE, ...CYCLE]);
  assert.equal(twice.occurrences[E.verticePositionKey(start)], 2);
  assert(!twice.over);
  assert.equal(third.winner, "draw");
  assert.equal(third.reason, "repetition");
  assert.equal(third.turn, 8);
  assert.equal(third.occurrences[E.verticePositionKey(start)], 3);
  assert.notEqual(E.verticePositionKey(start), E.verticePositionKey({ ...start, player: 1 }));
  assert(E.restoreVertice(third));
});
test("12 — bloqueio real desde abertura é empate, não derrotaCERCO", () => {
  const s = play(BLOCKED);
  assert.equal(s.winner, "draw");
  assert.equal(s.reason, "blocked");
  assert.equal(s.turn, 7);
  assert.equal(E.legalVerticeMoves({ ...s, over: false }).length, 0);
  assert(E.restoreVertice(s));
});
test("12 — limite60 emreplay real semterceirarepetição antecipada", () => {
  const before = play(LIMIT_MOVES.slice(0, -1), 1);
  assert.equal(before.turn, 59);
  assert(!before.over);
  const s = E.applyVerticeMove(before, LIMIT_MOVES.at(-1)).state;
  assert.equal(s.winner, "draw");
  assert.equal(s.reason, "limit");
  assert.equal(s.turn, 60);
  assert(E.restoreVertice(s));
});
test("12 — vitória prioriza limite60 e repetição (fronteira sintética explícita)", () => {
  const s = structuredClone(play(E.VERTICE_WIN_EXAMPLE.slice(0, 4)));
  s.turn = 59;
  const projected = E.previewVerticeMove(s, E.VERTICE_WIN_EXAMPLE[4]).state;
  s.occurrences[E.verticePositionKey(projected)] = 2;
  const result = E.applyVerticeMove(s, E.VERTICE_WIN_EXAMPLE[4]).state;
  assert.equal(result.turn, 60);
  assert.equal(result.winner, 1);
  assert.equal(result.reason, "control");
});
test("13 — preview,undo/redo,reload restauramrepetições e ramificações", () => {
  const s = play([...CYCLE, ...CYCLE]),
    raw = E.serializeVertice(s),
    u = E.undoVertice(s);
  assert(!u.over);
  assert.deepEqual(E.redoVertice(u), s);
  assert.deepEqual(E.restoreVertice(raw), s);
  const p = E.previewVerticeMove(u, CYCLE.at(-1));
  assert.deepEqual(p.state, s);
  assert.deepEqual(E.restoreVertice(E.serializeVertice(u)), u);
  assert.equal(E.serializeVertice(s), raw);
  const branch = E.applyVerticeMove(
    u,
    E.legalVerticeMoves(u).find((m) => m.to !== CYCLE.at(-1).to),
  ).state;
  assert.deepEqual(branch.future, []);
});
test("14 — reset e revanche zeramocorrências, mantendooualternandoinício", () => {
  const end = play(BLOCKED);
  assert.deepEqual(E.resetVertice(end), E.createVertice());
  assert.deepEqual(E.rematchVertice(end), E.createVertice(1));
  assert.equal(
    Object.values(E.rematchVertice(end).occurrences).reduce((a, b) => a + b, 0),
    1,
  );
});
test("restauração rejeita adulteração e não modifica objeto inválido", () => {
  const s = play(CYCLE);
  for (const key of [
    "board",
    "control",
    "scores",
    "supports",
    "influence",
    "occurrences",
    "history",
    "player",
    "turn",
    "winner",
  ]) {
    const b = structuredClone(s);
    b[key] = key === "winner" ? 0 : null;
    const raw = JSON.stringify(b);
    assert.equal(E.restoreVertice(b), null);
    assert.equal(JSON.stringify(b), raw);
  }
  assert.equal(E.restoreVertice({ ...s, extra: true }), null);
});
test("histórico versusbot respeitafronteira humana einiciador", () => {
  const s = play(CYCLE);
  assert.equal(E.undoVerticeToHuman(s).turn, 2);
  assert.deepEqual(E.redoVerticeToHuman(E.undoVerticeToHuman(s)), s);
  const opener = E.applyVerticeMove(E.createVertice(1), { from: 7, to: 6 }).state;
  assert.equal(E.undoVerticeToHuman(opener), opener);
});
test("500 partidas aleatórias preservam6peças/3vazios,controle,replay e máximo60", () => {
  let seed = 45;
  const outcomes = new Set();
  for (let n = 0; n < 500; n++) {
    let s = E.createVertice(n % 2);
    while (!s.over) {
      const ms = E.legalVerticeMoves(s);
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      s = E.applyVerticeMove(s, ms[seed % ms.length]).state;
      assert.equal(s.board.filter((x) => x === 0).length, 3);
      assert.equal(s.board.filter((x) => x === 1).length, 3);
      assert.equal(s.board.filter((x) => x === null).length, 3);
      assert.deepEqual(E.deriveControl(s.board).scores, s.scores);
      assert(s.turn <= 60);
    }
    assert(E.restoreVertice(s));
    outcomes.add(s.reason);
  }
  assert(outcomes.has("control"));
  assert(outcomes.has("repetition"));
});
test("bot evitaentregarvitória adversária, usaenginecomrepetição, níveislegais", () => {
  const trap = play(E.VERTICE_WIN_EXAMPLE.slice(0, 4));
  for (const difficulty of ["intermediate", "strong"]) {
    const r = chooseVerticeMove(trap, { difficulty, nodeBudget: 800 });
    assert.notEqual(E.applyVerticeMove(trap, r.move).state.winner, 1);
    assert(r.nodes <= r.nodeBudget);
    assert(r.limited);
  }
  for (const difficulty of ["beginner", "intermediate", "strong"]) {
    const r = chooseVerticeMove(E.createVertice(), { difficulty, nodeBudget: 800 });
    assert(
      E.legalVerticeMoves(E.createVertice()).some(
        (m) => m.from === r.move.from && m.to === r.move.to,
      ),
    );
  }
  assert.equal(chooseVerticeMove(play([...CYCLE, ...CYCLE])).move, null);
});
test("fallback assíncrono podecancelar semmutação", async () => {
  const s = E.createVertice(),
    raw = E.serializeVertice(s),
    controller = new AbortController(),
    promise = chooseVerticeMoveAsync(s, { difficulty: "strong", signal: controller.signal });
  controller.abort();
  await assert.rejects(promise, { name: "AbortError" });
  assert.equal(E.serializeVertice(s), raw);
});
