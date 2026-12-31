import test from "node:test";
import assert from "node:assert/strict";
import { swipeDirection } from "../dist/main-page-swipe.mjs";
test("somente o deslize horizontal amplo e intencional troca uma página", () => {
  assert.equal(swipeDirection(-110, 8, 350), 1);
  assert.equal(swipeDirection(110, -8, 350), -1);
  for (const gesture of [
    [70, 0, 200],
    [100, 65, 200],
    [80, 48, 200],
    [90, 41, 900],
    [100, 11, 200, 15],
    [0, 100, 200],
  ])
    assert.equal(swipeDirection(...gesture), null);
});
