import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ACTIVE_GAME_IDS } from "../dist/game-catalog.mjs";
import { GAME_PLAY_OBJECTIVES } from "../dist/approved-game-shell.mjs";
import { headingScrollTop } from "../dist/game-viewport.mjs";
const read = (path) => readFileSync(new URL(`../dist/${path}`, import.meta.url), "utf8");

test("as quinze partidas têm missão curta e a folha de apresentação integra o cache offline", () => {
  assert.deepEqual(Object.keys(GAME_PLAY_OBJECTIVES).sort(), [...ACTIVE_GAME_IDS].sort());
  for (const text of Object.values(GAME_PLAY_OBJECTIVES)) {
    assert.equal(typeof text, "string");
    assert.ok(text.length > 12 && text.length < 130);
  }
  assert.match(read("index.html"), /href="v7-play\.css"/);
  assert.match(read("app-cache-list.js"), /"v7-play\.css"/);
  assert.ok(Object.isFrozen(GAME_PLAY_OBJECTIVES));
});

test("apresentação ancora cabeçalho, sem estado ou soluções auxiliares", () => {
  assert.equal(headingScrollTop(200, 10, 900), 198);
  const shell = read("approved-game-shell.mjs");
  assert.match(shell, /heading\.prepend\(catalogBack\)/);
  assert.match(shell, /restoreCatalogBack\(\)/);
  assert.doesNotMatch(shell, /localStorage|sessionStorage|fetch\(|import\s+.*engine\.mjs/);
  const css = read("v7-play.css");
  assert.match(css, /data-v7-kind=duel/);
  assert.match(css, /@media\(min-width:900px\)/);
  assert.match(css, /data-v7-game=light[^\n]+data-v7-placeholder=true/);
  assert.doesNotMatch(css, /#c-board[^\n]*display:\s*block/);
  assert.match(
    read("app.mjs"),
    /game === "light" && label === "Prepare sua resposta" && !announcement/,
  );
});
