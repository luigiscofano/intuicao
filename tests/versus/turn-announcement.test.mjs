import test from "node:test";
import assert from "node:assert/strict";
import { renderVersusVictory } from "../../dist/versus-victory.mjs";

test("o cartão mantém o resultado acessível sem duplicar a região viva do duelo", () => {
  const host = { innerHTML: "" };
  renderVersusVictory(host, { game: "quinhao", winnerName: "Verde" });
  assert.match(host.innerHTML, /role="status" aria-label="Verde venceu"/);

  renderVersusVictory(host, {
    game: "quinhao",
    winnerName: "Verde",
    announce: false,
    reason: "Maior pontuação.",
  });
  assert.match(host.innerHTML, /role="group" aria-label="Verde venceu"/);
  assert.match(host.innerHTML, /Maior pontuação/);
  assert.doesNotMatch(host.innerHTML, /role="status"/);

  renderVersusVictory(host, { game: "quinhao", draw: true, announce: false });
  assert.match(host.innerHTML, /role="group" aria-label="Empate"/);
});
