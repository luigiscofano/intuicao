import assert from "node:assert/strict";
import fs from "node:fs";
import { root, store, $, timers, Element } from "./direct-ui-harness.mjs";
import { createAnswerProgress } from "../dist/answer-progress.mjs";
import { cutLevels } from "../dist/levels.mjs";
import { initCollection } from "../dist/collection-ui.mjs";
import { GEOMETRY_LEVELS } from "../dist/geometry-levels.mjs";
root.innerHTML = fs.readFileSync(
  new URL("../dist/index.html", import.meta.url),
  "utf8",
);
document.body = root;
globalThis.cancelAnimationFrame = (id) => timers.delete(id);
globalThis.matchMedia = () => ({ matches: false });
Element.prototype.replaceChildren = function () {
  this.innerHTML = "";
};
Element.prototype.insertBefore = function (node) {
  return this.appendChild(node);
};
Element.prototype.append = function (...nodes) {
  nodes.forEach((n) => this.appendChild(n));
};
Element.prototype.getAttribute = function (k) {
  return this.attrs[k] ?? null;
};
Element.prototype.hasAttribute = function (k) {
  return k in this.attrs;
};
Element.prototype.removeAttribute = function (k) {
  delete this.attrs[k];
};
globalThis.addEventListener = () => {};
globalThis.removeEventListener = () => {};
globalThis.window = globalThis;
await import("../dist/app.mjs");
const answers = createAnswerProgress(),
  middle = (board, target = board) => {
    target.dispatch("pointerdown", { button: 1, buttons: 4 });
    target.dispatch("mousedown", { button: 1, buttons: 4 });
    target.dispatch("pointerup", { button: 1, buttons: 0 });
    board.dispatch("auxclick", { button: 1 });
  };
for (const game of ["light", "cut"]) {
  root.querySelector(`[data-game="${game}"]`).click();
  $("level-grid").querySelector('[data-level="0"]').click();
  assert.equal($("level-prev").parentElement.attrs.class, "board-navigation");
  assert.equal($("level-next").parentElement, $("level-prev").parentElement);
  assert.ok(!$("scene").contains($("level-prev")));
  assert.equal(root.querySelectorAll("#level-prev").length, 1);
  assert.equal($("level-prev").disabled, true);
  assert.equal($("level-next").disabled, false);
  const initial = $("drawing").innerHTML;
  middle(
    $("scene"),
    $("drawing").querySelector(
      game === "cut" ? '[data-item="basic-cut"]' : '[data-item="0"]',
    ),
  );
  if (game === "cut") {
    assert.equal(answers.get("cut:" + cutLevels[0].id).failures, 1);
    assert.ok($("confirm").title.includes("rodinha"));
  } else assert.equal($("scene").attrs["aria-busy"], "false");
  $("reset").click();
  const stale = $("restart-original-confirm");
  $("level-next").click();
  assert.equal($("restart-original").open, false);
  const next = $("drawing").innerHTML;
  stale.click();
  assert.equal($("drawing").innerHTML, next);
  assert.equal(+$("level").value, 1);
  $("level-prev").click();
  assert.equal(+$("level").value, 0);
  const last = 79;
  $("level").dispatch("change", { target: { value: last } });
  assert.equal($("level-next").disabled, true);
  $("level-next").onclick();
  assert.equal(+$("level").value, last);
  assert.equal($("next").disabled, true);
  $("free").click();
  assert.equal($("level-prev").hidden, true);
  assert.equal($("level-next").hidden, true);
  console.log(
    "APROVADO",
    game,
    "navegação lateral, limites, modo livre, reinício antigo e botão central",
  );
}
root.querySelector('[data-game="light"]').click();
$("level-grid").querySelector('[data-level="0"]').click();
$("confirm").click();
assert.equal($("scene").attrs["aria-busy"], "true");
$("level-next").click();
assert.equal($("scene").attrs["aria-busy"], "false");
assert.equal(timers.size, 0);
const saved = () => JSON.parse(store.get("intuicao.collection.v1"));
const legacyCollection = initCollection({ hideOriginal() {} });
for (const game of ["elo", "prumo", "pacto"]) {
  const card = root.querySelector(`[data-collection="${game}"]`);
  if (game === "pacto") card.click();
  else {
    // Testa os controles históricos sem exigir que estes jogos apareçam no site.
    assert.equal(card, null);
    legacyCollection.activate(game);
  }
  $("collection").querySelector('[data-new-level="0"]').click();
  assert.equal($("c-level-prev").parentElement.attrs.class, "board-navigation");
  assert.equal(
    $("c-level-next").parentElement,
    $("c-level-prev").parentElement,
  );
  assert.ok(!$("c-board-surface").contains($("c-level-prev")));
  assert.equal(root.querySelectorAll("#c-level-prev").length, 1);
  assert.equal($("c-level-prev").disabled, true);
  assert.equal($("c-level-next").disabled, false);
  // Na campanha, o avanço principal só aparece após a vitória.
  assert.equal($("c-next").hidden, true);
  assert.equal($("c-next").disabled, true);
  const key = saved().lastSessions[game],
    before = structuredClone(saved().sessions[key].history.present);
  if (game === "elo") {
    middle($("c-board"), $("c-board").querySelector('[data-cell="0"]'));
    assert.equal(answers.get("elo:" + key).failures, 1);
    assert.deepEqual(saved().sessions[key].history.present, before);
    const l = GEOMETRY_LEVELS.elo[0],
      i = l.regions.findIndex((r) => l.fixed?.[r] === undefined);
    $("c-board")
      .querySelector(`[data-cell="${i}"]`)
      .dispatch("keydown", { key: "Enter" });
  } else {
    const n = store.get("intuicao.answers.v1");
    middle($("c-board"));
    assert.equal(store.get("intuicao.answers.v1"), n);
  }
  const draft = structuredClone(saved().sessions[key].history.present);
  $("c-reset").click();
  const stale = $("restart-collection-confirm");
  $("c-level-next").click();
  assert.equal($("restart-collection").open, false);
  const key2 = saved().lastSessions[game];
  assert.notEqual(key, key2);
  stale.click();
  assert.equal(saved().lastSessions[game], key2);
  $("c-level-prev").click();
  assert.equal(saved().lastSessions[game], key);
  assert.deepEqual(saved().sessions[key].history.present, draft);
  $("c-back").click();
  $("collection").querySelector('[data-new-level="79"]').click();
  assert.equal($("c-level-next").disabled, true);
  const last = saved().lastSessions[game];
  $("c-level-next").onclick();
  assert.equal(saved().lastSessions[game], last);
  assert.equal($("c-next").disabled, true);
  $("c-back").click();
  $("c-daily").click();
  const dailyKey = saved().lastSessions[game];
  assert.equal($("c-next").hidden, true);
  assert.equal($("c-next").disabled, true);
  // Diário datado é independente da campanha e não expõe setas.
  assert.equal($("c-level-prev"), undefined);
  assert.equal($("c-level-next"), undefined);
  assert.equal(saved().lastSessions[game], last);
  assert.equal(dailyKey, last);
  assert.deepEqual(saved().sessions[key].history.present, draft);
  $("c-mode-endless").click();
  for (let n = 0; n < 100; n++)
    await new Promise((resolve) => setImmediate(resolve));
  assert.equal($("c-level-prev"), undefined);
  assert.equal($("c-level-next"), undefined);
  assert.equal($("c-next").textContent, "Novo desafio →");
  assert.equal($("c-next").disabled, false);
  assert.equal($("c-next").hidden, false);
  // Sem Parar permite gerar outro desafio sem concluir a campanha.
  const endlessBefore = saved().endless[game];
  $("c-next").click();
  const endlessAfter = saved().endless[game];
  assert.notEqual(endlessAfter.seed, endlessBefore.seed);
  assert.equal(endlessAfter.number, endlessBefore.number + 1);
  assert.equal(endlessAfter.solved, endlessBefore.solved);
  assert.deepEqual(
    saved().sessions[key].history.present,
    draft,
    "Sem Parar não altera a tentativa da campanha",
  );
  console.log(
    "APROVADO",
    game,
    "navegação lateral, primeiro/último nível, tentativa restaurada, reinício antigo, diário e Sem Parar isolados",
  );
}
root.querySelector('[data-collection="desvio"]').click();
$("c-start-duel").click();
assert.equal($("c-level-next"), undefined);
assert.equal($("c-level-prev"), undefined);
console.log(
  "APROVADO: DESVIO sem setas de nível; navegação de Reflexos cancela a animação",
);

console.log("APROVADAS: cinco campanhas originais e da coleção");
