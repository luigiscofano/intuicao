import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { CATEGORY_GAMES } from "../dist/category-navigation.mjs";
import { GAME_INFO } from "../dist/game-info-content.mjs";
import { RULE_EXAMPLES } from "../dist/rules-examples.mjs";
import { GAME_NAV_ICONS } from "../dist/game-nav-icons.mjs";
const base = "0e1d637936c559fc25d55cd167dadba88ab9d5d1",
  root = new URL("..", import.meta.url),
  git = (a) => execFileSync("git", a, { cwd: root, encoding: "utf8" }),
  read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const ids = [
  "light",
  "cut",
  "elo",
  "prumo",
  "pacto",
  "sintonia",
  "repasse",
  "orbita",
  "desvio",
  "broto",
  "cerco",
  "vertice",
];
test("catalog has precisely twelve games and four versus in preserved order", () => {
  assert.deepEqual(CATEGORY_GAMES, {
    intuicao: ["light", "cut"],
    logica: ["elo", "prumo", "pacto", "sintonia", "repasse", "orbita"],
    versus: ["desvio", "broto", "cerco", "vertice"],
  });
  for (const o of [GAME_INFO, RULE_EXAMPLES, GAME_NAV_ICONS]) {
    assert(!Object.hasOwn(o, "trama"));
    assert.deepEqual(Object.keys(o).sort(), [...ids].sort());
  }
});
test("remaining game information, icons and instructional art are exactly preserved", async () => {
  for (const [file, key, current] of [
    ["game-info-content.mjs", "GAME_INFO", GAME_INFO],
    ["rules-examples.mjs", "RULE_EXAMPLES", RULE_EXAMPLES],
    ["game-nav-icons.mjs", "GAME_NAV_ICONS", GAME_NAV_ICONS],
  ]) {
    const source = git(["show", base + ":dist/" + file]),
      old = (await import("data:text/javascript;base64," + Buffer.from(source).toString("base64")))[
        key
      ];
    for (const id of ids) assert.deepEqual(current[id], old[id], file + "/" + id);
  }
});
test("TRAMA modules, host, card, imports and stylesheet are absent; save key not deleted", () => {
  assert(!existsSync(new URL("../dist/trama", import.meta.url)));
  const html = read("dist/index.html"),
    app = read("dist/app.mjs");
  assert(!/data-trama|id="trama"|trama\/ui\.css/.test(html));
  assert(!/createTrama|trama\/route|data-trama/.test(app));
  const nav = read("dist/category-navigation.mjs");
  assert(nav.includes("trama"), "deprecated links receive explicit fallback");
  assert(!/removeItem\(['"]intuicao\.trama\.v1|localStorage\.clear\(/.test(app + nav));
});
test("all remaining game-local modules and every platform asset stay byte-identical", () => {
  const entries = git(["ls-tree", "-r", base, "--", "dist"]).trim().split("\n");
  let count = 0;
  for (const line of entries) {
    const [meta, path] = line.split("\t");
    if (path.startsWith("dist/trama/")) continue;
    if (path === "dist/vertice/route.mjs") {
      assert.equal(read(path), git(["show", base + ":" + path]).replace(",[data-trama]", ""));
      continue;
    }
    const parts = path.split("/");
    if (parts.length < 3) continue;
    assert.equal(git(["hash-object", "--", path]).trim(), meta.split(" ")[2], path);
    count++;
  }
  assert(count > 100);
});
test("only explicitly registered shared removal files differ outside deleted game", () => {
  const allowed = new Set(
    [
      "README.md",
      "app.mjs",
      "category-navigation.mjs",
      "game-info-content.mjs",
      "game-info.css",
      "game-info.mjs",
      "game-nav-icons.mjs",
      "game-nav-scroll.mjs",
      "index.html",
      "platform.css",
      "rules-examples.css",
      "rules-examples.mjs",
      "rules-preview.mjs",
      "style.css",
      "vertice/route.mjs",
    ].map((f) => "dist/" + f),
  );
  for (const line of git(["ls-tree", "-r", base, "--", "dist"]).trim().split("\n")) {
    const [meta, path] = line.split("\t");
    if (path.startsWith("dist/trama/") || allowed.has(path)) continue;
    assert.equal(git(["hash-object", "--", path]).trim(), meta.split(" ")[2], path);
  }
});
