// Mapas CERCO/BROTO autorizados depois: estes sete arquivos permanecem fixos no commit de mapas.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8"),
  css = (g) => read(`dist/${g}/ui.css`),
  expected = [
    { base: "#e1edce", edge: "#73965e", ink: "#315e35" },
    { base: "#f5e7b2", edge: "#b99b46", ink: "#705a1d" },
  ];
test("TRAMA and VÉRTICE inherit exact CERCO base/edge/ink, not approximations", () => {
  for (const [g, p] of [
    ["cerco", "ce"],
    ["trama", "tr"],
    ["vertice", "ve"],
  ])
    for (let i = 0; i < 2; i++) {
      const rule = css(g).match(
        new RegExp("\\." + p + "-" + (g === "cerco" ? "team" : "player") + "-" + i + "\\{([^}]+)"),
      )?.[1];
      assert(rule, g);
      for (const [k, v] of Object.entries(expected[i]))
        assert(rule.includes(`--${p}-${k}:${v}`), `${g}/${i}/${k}`);
    }
});
test("colored piece backing, double yellow border, original icon viewport and no legacy blue/lilac tokens", () => {
  for (const [g, p] of [
    ["trama", "tr"],
    ["vertice", "ve"],
  ]) {
    const c = css(g),
      piece = c.match(new RegExp("#" + g + " \\." + p + "-piece\\{([^}]+)"))?.[1];
    assert(piece.includes(`background:var(--${p}-base)`));
    assert(piece.includes(`var(--${p}-edge)`));
    assert.match(
      c,
      new RegExp("\\." + p + "-piece\\." + p + "-player-1\\{[^}]*border-style:double"),
    );
    assert.match(c, /\.vs-mascot\{[^}]*overflow:hidden/);
    assert(!/#416e9b|#81579c|#91b4d4|#bda2d2|#dbe9f6|#ece0f5|#aabfe3|#c6b0e4/i.test(c));
    assert(!/azul|lilás|lilas/i.test(read(`dist/${g}/ui.mjs`)));
  }
});
test("every prior tracked file other than four UI files, scoped preview adapter and test/docs is byte-identical", () => {
  const git = (a) =>
      execFileSync("git", a, { cwd: new URL("..", import.meta.url), encoding: "utf8" }),
    base = "835a415aeb2b312cc11b2ca9bfe111ded847165f",
    allow = new Set([
      "dist/trama/ui.mjs",
      "dist/trama/ui.css",
      "dist/vertice/ui.mjs",
      "dist/vertice/ui.css",
      "dist/rules-preview.mjs",
    ]);
  let count = 0;
  for (const line of git(["ls-tree", "-r", base]).trim().split("\n")) {
    const [meta, path] = line.split("\t");
    if (allow.has(path) || /^(tests|docs)\//.test(path)) continue;
    assert.equal(
      git(["hash-object", "--", path]).trim(),
      new Set([
        "dist/broto/engine.mjs",
        "dist/broto/ui.mjs",
        "dist/broto/ui.css",
        "dist/cerco/engine.mjs",
        "dist/cerco/bot.mjs",
        "dist/cerco/ui.mjs",
        "dist/cerco/ui.css",
      ]).has(path)
        ? git(["rev-parse", "4423bc252a85d4a06e44ee4522c071915872a9ff:" + path]).trim()
        : meta.split(" ")[2],
      path,
    );
    count++;
  }
  assert(count > 100);
});
import { RULE_EXAMPLES } from "../dist/rules-examples.mjs";
import { GAME_INFO } from "../dist/game-info-content.mjs";
import { rulesPreviewMarkup } from "../dist/rules-preview.mjs";
test("preview adapter preserves all eleven other renders exactly and recolors only two approved SVGs", () => {
  const source = execFileSync(
      "git",
      ["show", "835a415aeb2b312cc11b2ca9bfe111ded847165f:dist/rules-preview.mjs"],
      { cwd: new URL("..", import.meta.url), encoding: "utf8" },
    ),
    fn = source
      .slice(source.indexOf("export function rulesPreviewMarkup"), source.indexOf("// Start"))
      .replace("export function", "function"),
    old = new Function("RULE_EXAMPLES", "GAME_INFO", fn + ";return rulesPreviewMarkup;")(
      RULE_EXAMPLES,
      GAME_INFO,
    );
  let untouched = 0;
  for (const game of Object.keys(RULE_EXAMPLES)) {
    const before = old(game),
      after = rulesPreviewMarkup(game);
    if (!["trama", "vertice"].includes(game)) {
      assert.equal(after, before, game);
      untouched++;
    } else {
      const oldSvg = RULE_EXAMPLES[game].svg,
        newSvg = oldSvg
          .replaceAll("#91cbd9", "#73965e")
          .replaceAll("#608cae", "#315e35")
          .replaceAll("#8b78b4", "#b99b46")
          .replaceAll("#675187", "#705a1d")
          .replaceAll("azuis", "verdes");
      assert.equal(after, before.replace(oldSvg, newSvg), game);
      assert(!/#91cbd9|#608cae|#8b78b4|#675187/.test(after));
    }
  }
  assert.equal(untouched, 11);
});
