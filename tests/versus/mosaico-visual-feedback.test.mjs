import assert from "node:assert/strict";
import test from "node:test";
import { applyMove, createState } from "../../dist/versus/games/mosaico/engine.mjs";
import { renderBoard } from "../../dist/versus/games/mosaico/view.mjs";

test("indicação visual acompanha o estado da jogada", () => {
  let before = createState();
  for (const [cell, orientation] of [
    [0, 2],
    [1, 2],
    [5, 0],
  ]) {
    before = applyMove(before, { type: "place", cell, orientation });
  }
  const move = { type: "place", cell: 6, orientation: 0 };
  const after = applyMove(before, move);
  assert.doesNotMatch(
    renderBoard(before, { pendingMove: move, previewState: after }),
    /mosaico-last-score/,
  );
  assert.match(renderBoard(after), /mosaico-last-score/);
  assert.doesNotMatch(renderBoard(createState()), /mosaico-last-score/);
});
