import assert from "node:assert/strict";
import test from "node:test";
import { applyMove, createState, getLegalMoves } from "../../dist/versus/games/estalo/engine.mjs";
import { renderBoard } from "../../dist/versus/games/estalo/view.mjs";

test("indicação visual acompanha o estado da jogada", () => {
  const state = createState();
  const pendingMove = getLegalMoves(state)[0];
  const after = applyMove(state, pendingMove);
  assert.match(
    renderBoard(state, { pendingMove, previewState: after }),
    /estalo-pulse-path--preview/,
  );
  assert.match(renderBoard(after), /Etapa 1 de \d+ da última cadeia/);
  assert.doesNotMatch(renderBoard(after), /estalo-pulse-path--preview/);
});
