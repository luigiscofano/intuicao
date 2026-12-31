import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
test("retry extends original circular control without altering original game styling", () => {
  const css = fs.readFileSync("dist/style.css", "utf8");
  const prior = execFileSync(
    "git",
    ["show", "ab0657cd5299ea68dbcd6610a910d311030fcbe7:dist/style.css"],
    { encoding: "utf8" },
  );
  assert.equal(
    css.replace(/,:is\(#cerco,#trama,#vertice\) \.result-retry[^\{]*(?=\{)/g, ""),
    prior,
  );
  assert.match(
    css,
    /:is\(#cerco,#trama,#vertice\) \.result-retry svg\{width:26px;height:26px;fill:none;stroke:currentColor/,
  );
});
test("TRAMA mascot tile and identity marker keep explicit bounded card dimensions", () => {
  const css = fs.readFileSync("dist/trama/ui.css", "utf8");
  assert.match(
    css,
    /#trama \.tr-player-card \.tr-piece\.tr-player-1\{width:24px;height:24px;flex:0 0 24px\}/,
  );
  assert.match(
    css,
    /\.tr-identities \.tr-player-card\{flex-direction:column;align-items:stretch;gap:12px\}/,
  );
  assert.match(
    css,
    /#trama \.tr-piece>\.vs-mascot\{[^}]*max-width:32px;max-height:32px[^}]*overflow:hidden/,
  );
  assert.match(css, /#trama \.tr-owner-mark\{[^}]*width:11px;height:11px/);
  assert(!/\.tr-player-1\{[^}]*rotate\(/.test(css));
});
