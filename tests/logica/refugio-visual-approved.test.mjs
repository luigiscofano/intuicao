import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { CAMPAIGN } from "../../dist/logica/games/refugio/campaign.mjs";
import {
  initialState,
  applyAction,
  checkState,
  solutionState,
} from "../../dist/logica/games/refugio/engine.mjs";
import { renderBoard } from "../../dist/logica/games/refugio/view.mjs";
import { readRefugioSkin, REFUGIO_SKIN_KEY } from "../../dist/logica/games/refugio/skin.mjs";

test("Normal preserva o SVG anterior exceto por assinaturas e hachura aprovadas", () => {
  const level = CAMPAIGN[0];
  const markup = renderBoard(level, initialState(level), { skin: "normal" });
  const svg = markup
    .slice(markup.indexOf("<svg"))
    .replace(
      /<g aria-hidden="true" pointer-events="none" class="logic-tile-signature"[\s\S]*?<\/g>/g,
      "",
    );
  const hatch =
    'width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#E1EDCE"/><path d="M-2 2L2 -2M0 10L10 0M8 12L12 8" stroke="#73965E" stroke-width="1.2" stroke-opacity=".64"/>';
  const historical =
    'width="7" height="7" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="#E1EDCE"/><path d="M-2 7L7 -2M0 9L9 0" stroke="#73965E" stroke-width="1.5"/>';
  assert.equal(svg.split(hatch).length, 2);
  // Ignora apenas a trama aprovada, mantendo todo o restante protegido pelo hash.
  assert.equal(
    createHash("sha256").update(svg.replace(hatch, historical)).digest("hex"),
    "361041bfcbdc9db9004f764cdfae69be821a6fe0b2c62de0a9f308e9852535b7",
  );
});

test("80 fases: ambas as skins preservam células, pistas, nomes e estados", () => {
  for (const level of CAMPAIGN) {
    const state = initialState(level);
    const snapshot = JSON.stringify({ level, state });
    for (const skin of ["normal", "identity"]) {
      const markup = renderBoard(level, state, { skin });
      assert.equal((markup.match(/data-cell=/g) ?? []).length, level.rows * level.cols);
      assert.equal(
        (markup.match(/class="refugio-leaf-marker"/g) ?? []).length,
        skin === "identity" ? level.markers.length : 0,
      );
      assert.equal((markup.match(/class="logic-tile-signature"/g) ?? []).length, 2);
      assert.equal(
        (markup.match(/aria-disabled="true"/g) ?? []).length,
        level.givens.filter((value) => value !== null).length,
      );
      for (const marker of level.markers)
        assert.ok(markup.includes(`marco ${marker.label}, livre, pista fixa`));
      assert.equal(JSON.stringify({ level, state }), snapshot);
    }
    assert.equal(checkState(level, solutionState(level)).valid, true);
  }
});

test("visual não altera uma partida editada nem o significado da verificação", () => {
  const level = CAMPAIGN[30];
  const index = level.givens.findIndex((value) => value === null);
  const state = applyAction(level, initialState(level), { type: "cell", index, tool: "wall" });
  const snapshot = JSON.stringify(state);
  const result = checkState(level, state);
  for (const skin of ["normal", "identity", "normal"]) renderBoard(level, state, { skin });
  assert.equal(JSON.stringify(state), snapshot);
  assert.deepEqual(checkState(level, state), result);
});

test("visual Folhas é usado mesmo com preferência Normal antiga e armazenamento bloqueado", () => {
  const storage = {
    getItem: () => "normal",
    setItem() {
      throw Error("não deve gravar");
    },
  };
  assert.equal(REFUGIO_SKIN_KEY, "intuicao:refugio:skin:v1");
  assert.equal(readRefugioSkin(storage), "identity");
  const blocked = {
    getItem() {
      throw Error("não deve ler");
    },
  };
  assert.equal(readRefugioSkin(blocked), "identity");
  const level = CAMPAIGN[0];
  const markup = renderBoard(level, initialState(level));
  assert.equal((markup.match(/class="refugio-leaf-marker"/g) ?? []).length, level.markers.length);
  assert.doesNotMatch(markup, /refugio-skin-picker|data-refugio-skin/);
});

test("Refúgio não registra mais ação de troca de visual na partida", () => {
  const ui = readFileSync(new URL("../../dist/logica/ui.mjs", import.meta.url), "utf8");
  assert.doesNotMatch(ui, /refugioSkinButton|writeRefugioSkin|data-refugio-skin/);
  assert.match(ui, /metadata.id === 'refugio' \? readRefugioSkin\(\)/);
});

test("AIIJ preservada continua transparente, sem ocupar o início do jogo", () => {
  const art = readFileSync(
    new URL("../../dist/platform-assets/refugio-aiij-folhas.svg", import.meta.url),
    "utf8",
  );
  assert.ok(art.includes("<svg"));
  assert.ok(!/<rect[^>]*width="900"[^>]*height="630"/.test(art));
  const shell = readFileSync(
    new URL("../../dist/approved-game-shell.mjs", import.meta.url),
    "utf8",
  );
  const css = readFileSync(new URL("../../dist/approved-game-shell.css", import.meta.url), "utf8");
  assert.match(css, /approved-tiles--refugio[^}]*aspect-ratio: 300 \/ 210/);
  assert.doesNotMatch(shell, /const tiles = element/);
  assert.match(shell, /hero\.append\(band\)/);
});
