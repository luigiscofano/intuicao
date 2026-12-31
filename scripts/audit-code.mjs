import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { extname } from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { parse } from "acorn";
import postcss from "postcss";
import prettier from "prettier";

const root = fileURLToPath(new URL("../", import.meta.url));
const codeScope = JSON.parse(readFileSync(new URL("./code-scope.json", import.meta.url), "utf8"));
const generated = new Set(codeScope.generatedAssets);
const protectedFiles = new Set([...codeScope.textualContracts, ...codeScope.manualMarkup]);
const extensions = new Set([".mjs", ".js", ".cjs", ".css", ".html", ".py", ".sh", ".yaml", ".yml"]);
const functions = new Set(["FunctionDeclaration", "FunctionExpression", "ArrowFunctionExpression"]);
const decisions = new Set([
  "IfStatement",
  "ConditionalExpression",
  "ForStatement",
  "ForInStatement",
  "ForOfStatement",
  "WhileStatement",
  "DoWhileStatement",
  "SwitchCase",
  "CatchClause",
  "LogicalExpression",
]);
const hash = (value) => createHash("sha256").update(value).digest("hex");
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" });

function classify(path) {
  if (generated.has(path)) return "dados-gerados";
  if (
    path.startsWith("dist/development/") ||
    path.startsWith("tests/fixtures/") ||
    /-history\.mjs$/.test(path)
  )
    return "arquivo-historico";
  if (path.startsWith("dist/")) return protectedFiles.has(path) ? "produto-contrato" : "produto";
  if (path.startsWith("tests/")) return "teste";
  if (path.startsWith(".github/")) return "ci";
  return "ferramenta";
}

// Cada função recebe uma medida própria; uma função aninhada não aumenta artificialmente a
// complexidade do chamador. O contador de decisões é informativo, não uma nota de qualidade.
function inspectJavaScript(source, path) {
  const tree = parse(source, {
    ecmaVersion: "latest",
    sourceType: path.endsWith(".mjs") ? "module" : "script",
    locations: true,
  });
  const items = [];
  function visit(node, parent, owner) {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) {
      for (const child of node) visit(child, parent, owner);
      return;
    }
    if (functions.has(node.type)) {
      const name =
        node.id?.name ??
        parent?.id?.name ??
        parent?.key?.name ??
        parent?.key?.value ??
        "(callback)";
      owner = {
        name: String(name),
        firstLine: node.loc.start.line,
        lines: node.loc.end.line - node.loc.start.line + 1,
        decisions: 0,
        parameters: node.params.length,
      };
      items.push(owner);
    }
    if (owner && decisions.has(node.type)) owner.decisions++;
    for (const [key, value] of Object.entries(node))
      if (!["loc", "start", "end", "raw"].includes(key)) visit(value, node, owner);
  }
  visit(tree, null, null);
  return { functions: items, statements: tree.body.length };
}

function inspectPython(source) {
  const code = `
import ast, json, sys
tree = ast.parse(sys.stdin.read())
types = (ast.FunctionDef, ast.AsyncFunctionDef, ast.Lambda)
decisions = (ast.If, ast.IfExp, ast.For, ast.AsyncFor, ast.While, ast.ExceptHandler, ast.BoolOp, ast.Match)
def count(node, top=True):
    if isinstance(node, types) and not top:
        return 0
    return int(isinstance(node, decisions)) + sum(count(c, False) for c in ast.iter_child_nodes(node))
rows = [{"name": getattr(n, "name", "(lambda)"), "firstLine": n.lineno,
         "lines": n.end_lineno-n.lineno+1, "decisions": count(n),
         "parameters": len(n.args.posonlyargs)+len(n.args.args)+len(n.args.kwonlyargs)+int(n.args.vararg is not None)+int(n.args.kwarg is not None)}
        for n in ast.walk(tree) if isinstance(n, types)]
print(json.dumps({"functions": rows, "statements": len(tree.body)}))
`;
  const result = spawnSync("python3", ["-c", code], { input: source, encoding: "utf8" });
  if (result.status !== 0) throw new Error(result.stderr.trim());
  return JSON.parse(result.stdout);
}

async function inspect(source, path) {
  const extension = extname(path);
  if ([".mjs", ".js", ".cjs"].includes(extension)) return inspectJavaScript(source, path);
  if (extension === ".py") return inspectPython(source);
  if (extension === ".css") {
    const tree = postcss.parse(source);
    let rules = 0,
      declarations = 0;
    tree.walkRules(() => rules++);
    tree.walkDecls(() => declarations++);
    return { functions: [], rules, declarations };
  }
  if (extension === ".sh") {
    const result = spawnSync("bash", ["-n"], { input: source, encoding: "utf8" });
    if (result.status !== 0) throw new Error(result.stderr.trim());
  } else {
    // HTML e YAML: valida a sintaxe sem reordenar atributos, espaços ou chaves de workflows.
    await prettier.format(source, {
      parser: extension === ".html" ? "html" : "yaml",
      embeddedLanguageFormatting: "off",
    });
  }
  return { functions: [] };
}

const files = git("ls-files", "-z")
  .split("\0")
  .filter((path) => extensions.has(extname(path)));
const rows = [];
for (const path of files) {
  const source = readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
  const classification = classify(path);
  const lines = source.split("\n");
  const row = {
    path,
    classification,
    lines: lines.length,
    maxLine: lines.reduce((largest, line) => Math.max(largest, line.length), 0),
  };
  if (["arquivo-historico", "dados-gerados"].includes(classification)) {
    // Hashes documentam as fontes congeladas, sem reformatar catálogos nem testemunhas.
    Object.assign(row, { status: "preservado", sha256: hash(source), functions: [] });
  } else {
    try {
      Object.assign(row, await inspect(source, path), { status: "analisado" });
    } catch (error) {
      Object.assign(row, { status: "revisar-sintaxe", error: error.message, functions: [] });
    }
  }
  rows.push(row);
}
const count = rows.reduce((sum, row) => sum + row.functions.length, 0);
const errors = rows.filter((row) => row.status === "revisar-sintaxe");
if (process.argv.includes("--tsv")) {
  console.log(
    "arquivo\tclassificacao\tlinhas\tmaior_linha\tfuncoes\tmaior_funcao\tmaior_decisoes\tstatus",
  );
  for (const row of rows) {
    const largest = Math.max(0, ...row.functions.map((item) => item.lines));
    const mostBranches = Math.max(0, ...row.functions.map((item) => item.decisions));
    console.log(
      [
        row.path,
        row.classification,
        row.lines,
        row.maxLine,
        row.functions.length,
        largest,
        mostBranches,
        row.status,
      ].join("\t"),
    );
  }
} else if (process.argv.includes("--check")) {
  console.log(
    `${rows.length} arquivos inventariados, ${count} funções em código analisável, ${errors.length} pendências de sintaxe.`,
  );
  for (const row of errors) console.error(`${row.path}: ${row.error}`);
  if (errors.length) process.exitCode = 1;
} else {
  console.log(
    JSON.stringify(
      { files: rows.length, functions: count, syntaxReview: errors.length, rows },
      null,
      2,
    ),
  );
}
