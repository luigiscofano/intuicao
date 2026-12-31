import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
const git = (args) =>
  execFileSync("git", args, { cwd: new URL("../", import.meta.url), encoding: "utf8" });
// Árvore de PR58/v201: referência independente da identidade do commit local.
// Retrato histórico da entrega de regras; a entrega posterior é protegida em presentation-scope.test.mjs.
const rulesRelease = "669fbe8b917bff01db99cb05582862b0818a5bb2";
const base = "34ca285ba6812a9dc15e23daf8caf2131af399c8";
const allowed = [
  "rules-examples.css",
  "rules-examples.mjs",
  "rules-preview.css",
  "rules-preview.mjs",
  "rules-logic-examples.mjs",
  "rules-versus-examples.mjs",
  "logica/ui.mjs",
  "versus/ui.mjs",
].map((p) => "dist/" + p);
test("retirar o controle de pausa preserva toda a distribuição restante de v202", () => {
  const v202 = "be8b58d9efbc05f553f5fd72a1f4cb527ecc6894";
  assert.equal(
    git([
      "diff",
      "--name-only",
      v202,
      rulesRelease,
      "--",
      "dist",
      ":(exclude)dist/rules-preview.css",
      ":(exclude)dist/rules-preview.mjs",
    ]),
    "",
  );
});
test("25 cartões não alteram motores, saves, campanhas, arte ou demais superfícies", () => {
  assert.equal(
    git([
      "diff",
      "--name-only",
      base,
      rulesRelease,
      "--",
      "dist",
      ...allowed.map((p) => ":(exclude)" + p),
    ]),
    "",
  );
  const normalize = (source) =>
    source
      .replace("import { rulesPreviewMarkup } from '../rules-preview.mjs';\n", "")
      .replace(/  function rulesMarkup\(\) \{[^]*?\n  \}/, "")
      .replaceAll("${rulesMarkup()}", "");
  for (const file of ["logica/ui.mjs", "versus/ui.mjs"]) {
    const previous = git(["show", base + ":dist/" + file]);
    const current = git(["show", rulesRelease + ":dist/" + file]);
    // Remove apenas a linha vazia deixada ao mover o mesmo cartão de ajuda.
    assert.equal(
      normalize(current).replace(/\n[ \t]*\n/g, "\n"),
      normalize(previous).replace(/\n[ \t]*\n/g, "\n"),
      file,
    );
  }
});
test("os onze exemplos preservam texto e geometria, salvo o rótulo de Reflexos, a instrução e os dois preenchimentos do Corte certo", async () => {
  const source = git(["show", base + ":dist/rules-examples.mjs"]);
  const prior = await import(
    "data:text/javascript;base64," + Buffer.from(source).toString("base64")
  );
  const { RULE_EXAMPLES } = await import("../dist/rules-examples.mjs");
  assert.equal(Object.keys(prior.RULE_EXAMPLES).length, 11);
  for (const [game, example] of Object.entries(prior.RULE_EXAMPLES)) {
    // As únicas exceções são o rótulo de Reflexos, a alça do Corte certo e seus dois preenchimentos contidos na moldura.
    const expected =
      game === "light"
        ? {
            ...example,
            steps: example.steps.map((step) => step.replace("Confirmar todos.", "Disparar raios.")),
          }
        : game === "cut"
          ? {
              ...example,
              steps: example.steps.map((step) =>
                step.replace(
                  "Ajuste a linha ou curva. No Desafio básico, mova na direção da seta; buracos e recortes vazios não entram na conta.",
                  "Arraste a alça na direção da seta para mover a linha ou curva. Buracos e recortes vazios não entram na conta.",
                ),
              ),
              svg: example.svg
                .replace(
                  '<rect x="18" y="35" width="19" height="70" rx="4" fill="#8b78b4" stroke="#a8b79c"/>',
                  '<path d="M20 40Q20 37 23 37H37V103H23Q20 103 20 100Z" fill="#8b78b4"/>',
                )
                .replace(
                  '<rect x="145" y="35" width="38" height="70" rx="4" fill="#8b78b4" stroke="#a8b79c"/>',
                  '<path d="M147 40Q147 37 150 37H183V103H150Q147 103 147 100Z" fill="#8b78b4"/>',
                ),
            }
          : example;
    assert.deepEqual(RULE_EXAMPLES[game], expected, game);
  }
});
