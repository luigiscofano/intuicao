// Prova pontual desta refatoração: a referência é a revisão aprovada da segunda etapa.
// Não é um teste que proíba mudanças funcionais autorizadas em versões futuras.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { extname } from "node:path";
import { parse } from "acorn";
import { sameRuntime } from "./code-equivalence.mjs";

const baseline = process.argv[2] ?? "efc778ac8612941159c4f34058cef4c7a3a8579d";
const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
const priorPaths = new Set(git("ls-tree", "-r", "--name-only", baseline).trim().split("\n"));
const changed = git("diff", "--name-only", baseline).trim().split("\n").filter(Boolean);
const old = (path) => git("show", `${baseline}:${path}`);
const read = (path) => readFileSync(path, "utf8");
const excludedControllers = new Set(["dist/broto/ui.mjs", "dist/cerco/ui.mjs"]);
const addedViews = new Set(["dist/broto/board-view.mjs", "dist/cerco/board-view.mjs"]);

function functionBody(source, name) {
  let found;
  function visit(node) {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) return node.forEach(visit);
    if (node.type === "FunctionDeclaration" && node.id.name === name) {
      assert.equal(found, undefined, `função duplicada: ${name}`);
      found = source.slice(node.body.start + 1, node.body.end - 1);
    }
    for (const child of Object.values(node)) visit(child);
  }
  visit(parse(source, { ecmaVersion: "latest", sourceType: "module" }));
  assert.notEqual(found, undefined, name);
  return found;
}
function section(source, first, last) {
  const start = source.indexOf(first);
  const end = source.indexOf(last, start + first.length);
  assert.ok(start >= 0 && end > start, first);
  return source.slice(start, end);
}
function equivalent(before, after, label) {
  assert.ok(
    sameRuntime(`function proof() {${before}}`, `function proof() {${after}}`, "fragment.mjs"),
    label,
  );
}
function proveBroto() {
  const before = old("dist/broto/ui.mjs");
  const after = read("dist/broto/board-view.mjs");
  const preparation = section(
    before,
    "    let pieces = state.board,",
    '    target.setAttribute("aria-busy"',
  );
  equivalent(
    preparation + "return { pieces, events, phase, isPreview, receiverCells, bloomCells };",
    functionBody(after, "prepareBrotoBoard"),
    "prévia",
  );
  const markup = section(
    before,
    "    target.innerHTML =\n      pieces",
    "    if (hadBoardFocus)",
  ).replace(/target\.innerHTML\s*=\s*/, "return ");
  equivalent(markup, functionBody(after, "brotoBoardMarkup"), "tabuleiro BROTO");
  for (const name of ["pieceMarkup", "pieceLabel", "avatar"])
    equivalent(functionBody(before, name), functionBody(after, name), name);
  equivalent(functionBody(before, "title"), functionBody(after, "brotoTurnTitle"), "turno BROTO");
  // Única simplificação de expressão: os dois ramos eram a mesma string literal.
  equivalent(
    functionBody(before, "previewText").replace(
      '${other === 1 ? "do adversário" : "do adversário"}',
      "do adversário",
    ),
    functionBody(after, "previewText"),
    "mensagem BROTO",
  );
}
function proveCerco() {
  const before = old("dist/cerco/ui.mjs");
  const after = read("dist/cerco/board-view.mjs");
  const markup = section(
    before,
    "    board.innerHTML = visibleState.board",
    "    if (hadFocus)",
  ).replace(/board\.innerHTML\s*=\s*/, "return ");
  equivalent(markup, functionBody(after, "cercoBoardMarkup"), "tabuleiro CERCO");
  for (const name of ["icon", "piece"])
    equivalent(functionBody(before, name), functionBody(after, name), name);
  equivalent(
    functionBody(before, "rulesMarkup"),
    functionBody(after, "cercoRulesMarkup"),
    "regras CERCO",
  );
}

let product = 0,
  tooling = 0,
  python = 0;
for (const path of changed) {
  const extension = extname(path);
  const isJS = [".mjs", ".js", ".cjs", ".css"].includes(extension);
  if (path.startsWith("dist/")) {
    if ([".md"].includes(extension) || path === "dist/app-cache-list.js") continue;
    if (addedViews.has(path) || excludedControllers.has(path)) continue;
    assert.ok(priorPaths.has(path), `recurso novo não previsto: ${path}`);
    assert.ok(isJS && sameRuntime(old(path), read(path), path), `produto: ${path}`);
    product++;
  } else if (priorPaths.has(path) && isJS && /^(tests|scripts|tools)\//.test(path)) {
    assert.ok(sameRuntime(old(path), read(path), path), `ferramenta/teste: ${path}`);
    tooling++;
  } else if (priorPaths.has(path) && extension === ".py") {
    const result = spawnSync(
      "python3",
      [
        "-c",
        "import ast,json,sys; a,b=json.load(sys.stdin); assert ast.dump(ast.parse(a),include_attributes=False)==ast.dump(ast.parse(b),include_attributes=False)",
      ],
      { input: JSON.stringify([old(path), read(path)]), encoding: "utf8" },
    );
    assert.equal(result.status, 0, `Python: ${path}\n${result.stderr}`);
    python++;
  }
}
proveBroto();
proveCerco();
console.log(
  `${product} arquivos de produto com AST/CSS idênticos; módulos BROTO/CERCO provados por blocos; ${tooling} JS de ferramentas/testes e ${python} Python com estrutura idêntica.`,
);
