import test from "node:test";
import assert from "node:assert/strict";
import { boardCornerClasses } from "../dist/board-corners.mjs";
test("quatro extremos e casas internas conservam seus índices", () => {
  assert.equal(boardCornerClasses(0, 8, 8), "board-corner-tl");
  assert.equal(boardCornerClasses(7, 8, 8), "board-corner-tr");
  assert.equal(boardCornerClasses(56, 8, 8), "board-corner-bl");
  assert.equal(boardCornerClasses(63, 8, 8), "board-corner-br");
  assert.equal(boardCornerClasses(1, 8, 8), "");
});
test("tabuleiros estreitos recebem todos os raios aplicáveis sem perder casas", () => {
  assert.equal(
    boardCornerClasses(0, 1, 1),
    "board-corner-tl board-corner-tr board-corner-bl board-corner-br",
  );
  assert.equal(boardCornerClasses(0, 1, 3), "board-corner-tl board-corner-bl");
  assert.equal(boardCornerClasses(2, 1, 3), "board-corner-tr board-corner-br");
  assert.equal(boardCornerClasses(-1, 4, 4), "");
});

import { readFileSync, readdirSync } from "node:fs";
test("os 30 azulejos atuais e históricos acompanham exatamente a curva da moldura", () => {
  for (const version of ["v4", "v7"]) {
    const folder = new URL(
      "../dist/platform-assets/game-emblems-" + version + "/",
      import.meta.url,
    );
    const files = readdirSync(folder).filter((name) => name.endsWith(".svg"));
    assert.equal(files.length, 15);
    for (const name of files) {
      const art = readFileSync(new URL(name, folder), "utf8");
      assert.match(art, /M0 24A24 24 0 0 1 24 0H44L0 44ZM120 96A24 24 0 0 1 96 120H76L120 76Z/);
      assert.doesNotMatch(art, /M0 24Q0 0 24 0/);
    }
  }
});
