import assert from "node:assert/strict";
import test from "node:test";
import { applyMove, createState } from "../../dist/versus/games/quinhao/engine.mjs";
import { renderBoard } from "../../dist/versus/games/quinhao/view.mjs";

test("indicação visual acompanha o estado da jogada", () => {
  const state = createState();
  const pendingMove = { type: "offer", start: state.baskets.at(-1).id };
  for (const html of [
    renderBoard(state, { pendingMove, previewState: applyMove(state, pendingMove) }),
    renderBoard(applyMove(state, pendingMove)),
  ]) {
    assert.equal((html.match(/class="quinhao-offer-position"/g) ?? []).length, 3);
    assert.match(html, /Posição 1 de 3 na oferta/);
    assert.match(html, /Posição 3 de 3 na oferta/);
  }
  assert.doesNotMatch(renderBoard(state), /quinhao-offer-position/);
});
