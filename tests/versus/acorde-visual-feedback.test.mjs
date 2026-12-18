import assert from "node:assert/strict";
import test from "node:test";
import { applyMove, createState, getLegalMoves } from "../../dist/versus/games/acorde/engine.mjs";
import { renderBoard } from "../../dist/versus/games/acorde/view.mjs";

test("indicação visual acompanha o estado da jogada", () => {
  const state = createState();
  const pendingMove = getLegalMoves(state)[0];
  const after = applyMove(state, pendingMove);
  const html = renderBoard(state, { pendingMove, previewState: after });
  assert.match(html, /acorde-cell--next-column/);
  assert.match(html, /Próxima: coluna/);
  assert.match(html, /Fora do eixo ativo/);
  assert.doesNotMatch(renderBoard(after), /acorde-cell--next-/);
});
