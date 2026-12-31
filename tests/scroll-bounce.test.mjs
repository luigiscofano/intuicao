import test from "node:test";
import assert from "node:assert/strict";
import {
  installScrollBounce,
  reachesScrollEnd,
  reachesScrollStart,
} from "../dist/scroll-bounce.mjs";

test("identifica somente o limite inferior de documentos roláveis", () => {
  assert.equal(reachesScrollEnd(0, 800, 800), false);
  assert.equal(reachesScrollEnd(1, 801, 800), false);
  assert.equal(reachesScrollEnd(0, 1200, 800), false);
  assert.equal(reachesScrollEnd(395, 1200, 800), false);
  assert.equal(reachesScrollEnd(398, 1200, 800), true);
  assert.equal(reachesScrollEnd(401, 1200, 800), true);
});

test("identifica somente o limite superior de documentos roláveis", () => {
  assert.equal(reachesScrollStart(0, 800, 800), false);
  assert.equal(reachesScrollStart(1, 801, 800), false);
  assert.equal(reachesScrollStart(0, 1200, 800), true);
  assert.equal(reachesScrollStart(2, 1200, 800), true);
  assert.equal(reachesScrollStart(3, 1200, 800), false);
  assert.equal(reachesScrollStart(400, 1200, 800), false);
});

test("celular, app instalado e prévia não instalam a mola de desktop", () => {
  for (const [matches, standalone, search] of [
    [true, false, ""],
    [false, true, ""],
    [false, false, "?app=1"],
  ]) {
    const doc = { documentElement: {} };
    const listeners = new Set();
    const media = {
      matches,
      addEventListener: (type, fn) => {
        assert.equal(type, "change");
        listeners.add(fn);
      },
      removeEventListener: (type, fn) => {
        assert.equal(type, "change");
        listeners.delete(fn);
      },
    };
    const win = {
      matchMedia: (query) => {
        assert.match(query, /any-pointer: coarse/);
        assert.match(query, /display-mode: standalone/);
        return media;
      },
      navigator: { standalone },
      location: { search },
      addEventListener: () => assert.fail("a rolagem nativa não usa ouvintes de desktop"),
    };
    const cleanup = installScrollBounce(doc, win);
    assert.equal(listeners.size, 1);
    assert.equal(installScrollBounce(doc, win), cleanup);
    cleanup();
    assert.equal(listeners.size, 0);
  }
});
