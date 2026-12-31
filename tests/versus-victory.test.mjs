import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { renderVersusVictory } from "../dist/versus-victory.mjs";
const base = "7e6c42ab1319acf1e4cb34eb1de29ceffadd71ea",
  root = new URL("..", import.meta.url),
  git = (a) => execFileSync("git", a, { cwd: root, encoding: "utf8" }),
  read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
test("all existing production except four versus UI integrations and stylesheet registration stays exact", () => {
  const allow = new Set([
    "dist/broto/ui.mjs",
    "dist/cerco/ui.mjs",
    "dist/vertice/ui.mjs",
    "dist/collection-ui.mjs",
    "dist/index.html",
  ]);
  let count = 0;
  for (const line of git(["ls-tree", "-r", base, "--", "dist"]).trim().split("\n")) {
    const [meta, path] = line.split("\t");
    if (allow.has(path)) continue;
    assert.equal(git(["hash-object", "--", path]).trim(), meta.split(" ")[2], path);
    count++;
  }
  assert(count > 100);
  for (const path of ["dist/result-motion.mjs", "dist/game-victory.mjs", "dist/game-victory.css"])
    assert.equal(read(path), git(["show", base + ":" + path]));
});
test("helper renders explicit actual winner, same supplied emblem, fresh/static/draw/loss and escapes names", () => {
  const host = { innerHTML: "" },
    prior = globalThis.matchMedia;
  globalThis.matchMedia = () => ({ matches: false });
  try {
    for (const owner of [0, 1]) {
      const args = {
        winnerName: "Jogador " + (owner + 1),
        owner,
        emblem: '<span data-character="coral"></span>',
        animate: true,
      };
      renderVersusVictory(host, args);
      assert(host.innerHTML.includes("vv-owner-" + owner));
      assert(host.innerHTML.includes("vv-animate"));
      assert(host.innerHTML.includes(args.emblem));
      assert(host.innerHTML.includes("PARABÉNS!"));
      renderVersusVictory(host, { ...args, animate: false });
      assert(host.innerHTML.includes("vv-static"));
    }
    renderVersusVictory(host, { draw: true, animate: true });
    assert(host.innerHTML.includes("vv-draw"));
    assert(host.innerHTML.includes("vv-static"));
    assert(!host.innerHTML.includes("PARABÉNS!"));
    renderVersusVictory(host, { winnerName: "Adversário", lost: true });
    assert(host.innerHTML.includes("vv-loss"));
    assert(!host.innerHTML.includes("PARABÉNS!"));
    renderVersusVictory(host, { winnerName: '<script>&"' });
    assert(!host.innerHTML.includes("<script>"));
    assert(host.innerHTML.includes("&lt;script&gt;&amp;&quot;"));
    globalThis.matchMedia = () => ({ matches: true });
    renderVersusVictory(host, { animate: true });
    assert(host.innerHTML.includes("vv-static"));
    assert(!host.innerHTML.includes("vv-animate"));
  } finally {
    globalThis.matchMedia = prior;
  }
});
test("helper is display-only with no state/storage/timers and scoped reduced-motion CSS", () => {
  const source = read("dist/versus-victory.mjs"),
    css = read("dist/versus-victory.css");
  assert(
    !/localStorage|sessionStorage|setTimeout|setInterval|apply\w*Move|addEventListener/.test(
      source,
    ),
  );
  assert(css.includes("@media(prefers-reduced-motion:reduce)"));
  assert(css.includes("animation:none!important"));
  assert(css.includes("pointer-events:none"));
  assert(css.includes("#b-result:has(.vv-owner-1)"));
  assert(!/(^|\n)(body|button|svg|\.result-badge)\s*\{/.test(css));
});
test("BROTO final helper is inside duel-over branch; other integrations retain cleanup and dedicated child", () => {
  const b = read("dist/broto/ui.mjs");
  const start = b.indexOf("if(state.duelOver)"),
    end = b.indexOf("else{", start);
  assert(start >= 0 && b.slice(start, end).includes("renderVersusVictory"));
  for (const [game, p] of [
    ["broto", "b"],
    ["cerco", "ce"],
    ["vertice", "ve"],
  ]) {
    const source = read("dist/" + game + "/ui.mjs");
    assert(source.includes('id="' + p + '-victory"'));
    assert(source.includes("animate:celebrate"));
    assert(
      source.includes("querySelectorAll('.versus-victory')") ||
        source.includes("querySelector('.versus-victory')"),
    );
  }
  const c = read("dist/collection-ui.mjs");
  assert(c.includes("game==='desvio'?'<div id=\"c-versus-result\""));
  assert(c.includes("function showDuelResult"));
});
test("four games have genuinely distinct mechanical scenes and independent animation tracks", () => {
  const marks = {
      desvio: ["vv-route", "vv-arrival"],
      broto: ["vv-grow", "vv-flower", "vv-harvest"],
      cerco: ["vv-wall-a", "vv-wall-b", "vv-wall-c", "vv-wall-d"],
      vertice: ["vv-control-a", "vv-control-b", "vv-control-c"],
    },
    scenes = [];
  for (const [game, required] of Object.entries(marks)) {
    const host = { innerHTML: "" };
    renderVersusVictory(host, { game, winnerName: "Jogador 1", animate: true });
    assert(host.innerHTML.includes("vv-game-" + game));
    const scene = host.innerHTML.match(/<svg class="vv-scene[\s\S]*?<\/svg>/)?.[0];
    assert(scene);
    for (const name of required) assert(scene.includes(name), game + "/" + name);
    for (const [other, names] of Object.entries(marks))
      if (other !== game)
        for (const name of names) assert(!scene.includes(name), game + " must not reuse " + other);
    scenes.push(scene);
  }
  assert.equal(new Set(scenes).size, 4);
  const css = read("dist/versus-victory.css");
  for (const name of [
    "vv-trace",
    "vv-sprout",
    "vv-bloom",
    "vv-gather-a",
    "vv-gather-b",
    "vv-close",
    "vv-ring",
  ])
    assert(css.includes("@keyframes " + name));
  for (const game of ["broto", "cerco", "vertice"])
    assert(read("dist/" + game + "/ui.mjs").includes("game:'" + game + "'"));
  assert(read("dist/collection-ui.mjs").includes("game:'desvio'"));
});
import { deriveControl } from "../dist/vertice/engine.mjs";
test("VÉRTICE scene depicts an actual valid three-empty control victory", () => {
  const host = { innerHTML: "" };
  renderVersusVictory(host, { game: "vertice" });
  const board = Array(9).fill(null),
    coords = (markup) =>
      [...markup.matchAll(/<circle cx="(\d+)" cy="(\d+)"/g)].map(
        (m) => [12, 37, 62].indexOf(+m[2]) * 3 + [35, 85, 135].indexOf(+m[1]),
      );
  for (const [className, owner] of [
    ["vv-supports", 0],
    ["vv-other-supports", 1],
  ]) {
    const circles = host.innerHTML.match(
      new RegExp('<g class="' + className + '">([\\s\\S]*?)<\\/g>'),
    )?.[1];
    assert(circles);
    const cells = coords(circles);
    assert.equal(cells.length, 3);
    for (const c of cells) {
      assert(c >= 0 && c < 9);
      assert.equal(board[c], null);
      board[c] = owner;
    }
  }
  const result = deriveControl(board);
  assert.deepEqual(result.scores, [3, 0]);
  for (const ring of ["a", "b", "c"]) {
    const markup = host.innerHTML.match(
      new RegExp('<g class="vv-control vv-control-' + ring + '">([\\s\\S]*?)<\\/g>'),
    )?.[1];
    const [c] = coords(markup);
    assert.equal(board[c], null);
    assert.equal(result.control[c], 0);
  }
});
