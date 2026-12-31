import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
test("authorized presentation refinements only; gameplay untouched", () => {
  const base = "e4efb71e857855575df00dae54244d44dcd61830",
    changed = execFileSync("git", ["diff", "--name-only", base, "--", "dist"], { encoding: "utf8" })
      .trim()
      .split("\n")
      .filter(Boolean);
  assert.deepEqual(changed, [
    "dist/compact-play.css",
    "dist/game-sections.css",
    "dist/index.html",
    "dist/repasse/ui.css",
  ]);
  const css = fs.readFileSync("dist/repasse/ui.css", "utf8");
  assert.match(css, /@media\(min-width:681px\)/);
  assert.match(css, /var\(--r-inner-cols\)\*76px/);
  assert.match(css, /#repasse \.r-workspace\.rules-open\{grid-template-columns:minmax\(0,1fr\)/);
  assert.match(css, /#repasse \.repasse-selection>\.json-import-disclosure\{margin-top:12px/);
});

test("home prompt exact and controls spaced", () => {
  const h = fs.readFileSync("dist/index.html", "utf8"),
    c = fs.readFileSync("dist/compact-play.css", "utf8");
  assert.match(h, /<h2 class="category-prompt">ESCOLHA SEU ESTILO DE PUZZLE:<\/h2>/);
  assert.match(c, /margin:8px auto 12px/);
  assert.match(c, /stage-tools\{gap:12px/);
  assert.match(
    fs.readFileSync("dist/repasse/ui.css", "utf8"),
    /r-board-surface\{border-radius:18px;outline:2px/,
  );
});
