import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
test("destination count and next action share a compact footer with preserved feedback and frame", () => {
  const s = fs.readFileSync("dist/sintonia/ui.mjs", "utf8"),
    c = fs.readFileSync("dist/sintonia/ui.css", "utf8");
  assert.equal((s.match(/class="s-progress-row"/g) || []).length, 1);
  assert.ok(s.includes('id="s-arrived"'));
  assert.ok(s.includes('id="s-next"'));
  assert.ok(s.includes('id="s-status" role="status"'));
  assert.match(c, /s-progress-row #s-arrived\{font-size:24px/);
  assert.match(c, /s-progress-row>\.level-actions\{[^}]*border:0/);
  assert.match(c, /s-board-surface\{background:#fff\}/);
});

test("destination card is smaller and aligns to the board while desktop commands reserve real space", () => {
  const c = fs.readFileSync("dist/sintonia/ui.css", "utf8"),
    p = fs.readFileSync("dist/compact-play.css", "utf8");
  assert.match(c, /grid-template-columns:minmax\(0,1fr\) 104px/);
  assert.match(c, /min-height:52px/);
  assert.match(
    c,
    /s-surface:has\(\.s-board-navigation>\.level-arrow\)>\.s-progress-row\{padding-inline:69px/,
  );
  assert.match(c, /padding-inline:8px;gap:8px/);
  assert.match(p, /s-board-surface\{column-gap:24px;padding-right:calc/);
  assert.match(p, /s-board-surface>\.s-command-row\{position:static;right:auto;min-width:0/);
  assert.doesNotMatch(p, /s-command-row\{position:relative;right:clamp/);
});
