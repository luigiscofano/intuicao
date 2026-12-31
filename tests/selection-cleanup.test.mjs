import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
test("standalone quantity/disponibility notices removed; rules, boards and phase counters preserved", () => {
  const html = fs.readFileSync("dist/index.html", "utf8");
  assert.ok(!html.includes("Todos os níveis estão disponíveis. Escolha um número para começar."));
  for (const p of [
    "dist/collection-ui.mjs",
    "dist/sintonia/ui.mjs",
    "dist/repasse/ui.mjs",
    "dist/orbita/ui.mjs",
  ]) {
    const s = fs.readFileSync(p, "utf8");
    assert.doesNotMatch(s, /80 níveis em seis|Todos estão disponíveis|CAMPANHA DE 80 NÍVEIS/);
    assert.match(s, /rulesPreviewMarkup/);
  }
  for (const p of [
    "dist/rules-examples.css",
    "dist/rules-preview.mjs",
    "dist/sintonia/campaign.mjs",
    "dist/repasse/campaign.mjs",
    "dist/orbita/campaign.mjs",
  ])
    assert.ok(
      fs
        .readFileSync(p)
        .equals(
          execFileSync("git", ["show", "ed44d62b143d71555a158bc52e6e62620521330c:" + p], {
            maxBuffer: 20e6,
          }),
        ),
      p,
    );
});
test("Repasse removes only statistic widgets and retains status plus next level", () => {
  const s = fs.readFileSync("dist/repasse/ui.mjs", "utf8");
  assert.doesNotMatch(s, /id="r-removed"|id="r-matched"/);
  assert.match(s, /id="r-status" class="r-feedback" role="status"/);
  assert.match(s, /id="r-next"/);
  assert.match(s, /id="r-stage-label"/);
});
test("phase arrows have scoped larger geometry; frames do not clip or resize boards", () => {
  const s = fs.readFileSync("dist/level-arrows.css", "utf8");
  assert.match(s, /width:52px/);
  assert.match(s, /width:48px/);
  assert.match(s, /font-size:32px/);
  assert.match(s, /font-size:30px/);
  assert.doesNotMatch(s, /overflow:hidden|clip-path|#.*undo|#.*redo/);
  assert.match(s, /outline:2px/);
});
