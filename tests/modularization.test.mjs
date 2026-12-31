// O commit anterior é a referência de comportamento para esta extração, não uma nova implementação.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { parse } from "acorn";
import { sameRuntime } from "../scripts/code-equivalence.mjs";

const reference = "3364663590115b12a4e5e816846dc6eec6494bf4";
const original = (path) =>
  execFileSync("git", ["show", `${reference}:${path}`], { encoding: "utf8" });
const current = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

function nodes(source, predicate) {
  const found = [];
  function visit(value) {
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) return value.forEach(visit);
    if (predicate(value)) found.push(value);
    for (const child of Object.values(value)) visit(child);
  }
  visit(parse(source, { ecmaVersion: "latest", sourceType: "module" }));
  return found;
}
function functionBody(source, name) {
  const [node, ...others] = nodes(
    source,
    (n) => n.type === "FunctionDeclaration" && n.id.name === name,
  );
  assert.ok(node && !others.length, name);
  return source.slice(node.body.start + 1, node.body.end - 1);
}
function section(source, first, last) {
  const start = source.indexOf(first);
  const end = source.indexOf(last, start + first.length);
  assert.ok(start >= 0 && end > start, first);
  return source.slice(start, end);
}
function equivalent(a, b, label) {
  // Inclui operandos, IDs, textos, expressões, raw/cooked dos templates e ordem das operações.
  // Somente a assinatura/parametrização explicitamente demonstrada abaixo fica fora da comparação.
  assert.ok(
    sameRuntime(`function proof() {${a}}`, `function proof() {${b}}`, "fragment.mjs"),
    label,
  );
}
const app = original("dist/app.mjs");
const board = current("dist/original-board-view.mjs");
const controls = current("dist/original-controls-view.mjs");
const collection = original("dist/collection-ui.mjs");
const collectionBoard = current("dist/collection-board-view.mjs");
const collectionControls = current("dist/collection-controls-view.mjs");

test("Reflexos e Corte: os blocos de desenho, a geometria e parâmetros permanecem idênticos", () => {
  const light = section(
    app,
    '    if (phase !== "editing") {\n      const distance',
    "    const message =\n      r.status",
  );
  const cut = section(
    app,
    "    const holes = state.holes.map",
    '    $("cut-goal-caption").innerHTML',
  );
  equivalent(
    'let svg = "";' + light + "return svg;",
    functionBody(board, "lightBoardMarkup"),
    "SVG Reflexos",
  );
  equivalent(
    'let svg = "";' +
      cut.replace("advancedCutHandles(c, p)", "advancedCutHandles(c, p, state)") +
      "return svg;",
    functionBody(board, "cutBoardMarkup"),
    "SVG Corte",
  );
  for (const name of ["cutHandle", "advancedCutHandles"])
    equivalent(functionBody(app, name), functionBody(board, name), name);
});

test("Reflexos e Corte: controles livres e importação mantêm as mesmas strings e opções", () => {
  const endless = section(
    app,
    "  const o = endlessRun.options;",
    '  $("original-endless-storage").hidden',
  ).replace(/endlessPanel\.innerHTML\s*=\s*/, "return ");
  const imported = section(
    app,
    "  customPanel.innerHTML =\n",
    '  $("original-json-help").textContent',
  ).replace(/customPanel\.innerHTML\s*=\s*/, "return ");
  equivalent(endless, functionBody(controls, "originalEndlessMarkup"), "Sem Parar");
  equivalent(imported, functionBody(controls, "originalImportMarkup"), "importar JSON");
  equivalent(
    functionBody(app, "cutControlGuide").replace("const l = currentLevel();", ""),
    functionBody(controls, "cutControlGuide"),
    "orientações",
  );
});

test("Coleção: casas, sobreposição e identificação dos jogadores preservam o HTML/SVG", () => {
  const cells = section(
    collection,
    "    for (let i = 0; i < n; i++) {\n      let content",
    "    board.innerHTML =\n      cells",
  );
  equivalent(
    'let cells = "";' + cells + "return cells;",
    functionBody(collectionBoard, "collectionCellsMarkup"),
    "casas",
  );
  equivalent(
    functionBody(collection, "overlay"),
    functionBody(collectionBoard, "collectionOverlayMarkup"),
    "sobreposição",
  );
  const players = section(
    collection,
    '      $("c-duel-players").innerHTML = [0, 1]',
    "    }\n    renderPactoCheck(check);",
  ).replace('$("c-duel-players").innerHTML =', "return");
  equivalent(players, functionBody(collectionBoard, "desvioPlayersMarkup"), "jogadores");
});

test("Coleção: controles, estratégias e editor preservam decisões e conteúdo", () => {
  const names = {
    endlessControls: "collectionEndlessMarkup",
    notes: "collectionNotes",
    toolbar: "collectionToolbarMarkup",
    strategy: "collectionStrategy",
    advancedTools: "collectionAdvancedMarkup",
    jsonImportPanel: "collectionImportMarkup",
  };
  for (const [before, after] of Object.entries(names)) {
    let body = functionBody(collection, before);
    if (before === "jsonImportPanel") body = body.replaceAll("META[game].name", "gameName");
    equivalent(body, functionBody(collectionControls, after), before);
  }
});

test("Repasse: nomes, instruções, setas e caixas têm a mesma implementação", () => {
  const before = original("dist/repasse/ui.mjs");
  const after = current("dist/repasse/board-view.mjs");
  for (const name of [
    "boxName",
    "recipientName",
    "transferSummary",
    "levelLesson",
    "arrowsMarkup",
    "boxMarkup",
  ]) {
    equivalent(functionBody(before, name), functionBody(after, name), name);
  }
});

test("Sessões Sintonia e Repasse: transições, migração, histórico e persistência mantêm os corpos anteriores", () => {
  const groups = {
    sintonia: [
      "updatedSintoniaCampaignIndex",
      "freshSintoniaData",
      "normalizeSintoniaData",
      "endlessOptions",
    ],
    repasse: [
      "freshRepasseData",
      "normalizeRepasseData",
      "restoreRepasseSession",
      "serializeRepasseSession",
      "commitRepasseCommand",
      "recordRepasseCompletion",
      "endlessOptions",
    ],
  };
  for (const [game, names] of Object.entries(groups)) {
    const before = original(`dist/${game}/ui.mjs`);
    const after = current(`dist/${game}/session-state.mjs`);
    for (const name of names)
      equivalent(functionBody(before, name), functionBody(after, name), `${game}: ${name}`);
  }
});
