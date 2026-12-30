import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import prettier from "prettier";
import postcss from "postcss";
import { canonicalSource, sameRuntime } from "./code-equivalence.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const scope = JSON.parse(
  readFileSync(new URL("./code-scope.json", import.meta.url), "utf8"),
);
const generated = new Set(scope.generatedAssets);
const textualContracts = new Set(scope.textualContracts);
const manualMarkup = new Set(scope.manualMarkup);
const options = {
  parser: "babel",
  printWidth: 100,
  tabWidth: 2,
  singleQuote: false,
  quoteProps: "preserve",
  semi: true,
  trailingComma: "all",
  embeddedLanguageFormatting: "off",
};
const git = (...args) =>
  execFileSync("git", args, { cwd: root, encoding: "utf8" });
const read = (path) =>
  readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const sourceFiles = git(
  "ls-files",
  "-z",
  "dist/*.mjs",
  "dist/*.js",
  "dist/*.css",
)
  .split("\0")
  .filter((path) => path && !path.startsWith("dist/development/"));

/** Indenta sem reescrever seletores, valores (inclusive variáveis), ou cascata. */
function conservativeCSS(source) {
  const tree = postcss.parse(source);
  const indent = (depth) => "  ".repeat(depth);
  function visit(parent, depth) {
    const nodes = parent.nodes ?? [];
    if (nodes.at(-1)?.type === "decl") parent.raws.semicolon = true;
    for (const [index, node] of nodes.entries()) {
      if (node.raws.before === undefined || /^\s*$/.test(node.raws.before)) {
        node.raws.before =
          parent.type === "root" && index === 0 ? "" : `\n${indent(depth)}`;
      }
      if (
        node.type === "decl" &&
        !node.prop.startsWith("--") &&
        /^\s*:\s*$/.test(node.raws.between ?? ":")
      ) {
        node.raws.between = ": ";
      }
      if (node.nodes) {
        if (/^\s*$/.test(node.raws.between ?? "")) node.raws.between = " ";
        visit(node, depth + 1);
        if (/^\s*$/.test(node.raws.after ?? "")) {
          node.raws.after = node.nodes.length ? `\n${indent(depth)}` : "";
        }
      }
    }
  }
  visit(tree, 0);
  tree.raws.after = "\n";
  return tree.toString();
}

async function format(path, source) {
  if (!path.endsWith(".css")) return prettier.format(source, options);
  const formatted = await prettier.format(source, {
    ...options,
    parser: "css",
  });
  return sameRuntime(source, formatted, path)
    ? formatted
    : conservativeCSS(source);
}

function compare(ref) {
  const changed = git("diff", "--name-only", ref, "--", "dist")
    .trim()
    .split("\n")
    .filter(Boolean);
  let count = 0;
  for (const path of changed) {
    if (path.endsWith(".md")) continue; // Documentação não faz parte da distribuição pública.
    if (path === "dist/app-cache-list.js") continue; // Regenerado e validado pelo gerador oficial de cache.
    if (
      !sourceFiles.includes(path) ||
      generated.has(path) ||
      textualContracts.has(path)
    ) {
      throw Error(`Alteração fora do escopo da refatoração: ${path}`);
    }
    if (!sameRuntime(git("show", `${ref}:${path}`), read(path), path)) {
      throw Error(`Estrutura ou conteúdo semântico divergente: ${path}`);
    }
    count++;
  }
  console.log(
    `${count} arquivos de produção com árvores e conteúdos equivalentes a ${ref}.`,
  );
}

async function validate(write) {
  const failures = [];
  let count = 0;
  for (const path of sourceFiles) {
    if (generated.has(path)) continue;
    const source = read(path);
    if (textualContracts.has(path) || manualMarkup.has(path)) {
      // Sintaxe validada, mas o layout textual protegido/específico não é reformatado.
      canonicalSource(source, path);
      continue;
    }
    const result = await format(path, source);
    if (!sameRuntime(source, result, path)) {
      failures.push(`${path}: formatação alteraria estrutura/conteúdo.`);
    } else if (source !== result) {
      if (write) writeFileSync(new URL(`../${path}`, import.meta.url), result);
      else failures.push(`${path}: execute npm run format:code.`);
    }
    count++;
  }
  if (failures.length) throw Error(failures.join("\n"));
  console.log(
    `Formatação verificada: ${count} arquivos; ${textualContracts.size} contratos textuais, ${manualMarkup.size} layouts manuais, ${generated.size} dados gerados preservados.`,
  );
}

const [mode, reference] = process.argv.slice(2);
if (mode === "--compare" && reference) compare(reference);
else if (mode === "--write" || mode === "--check")
  await validate(mode === "--write");
else throw Error("Use --check, --write ou --compare <commit>.");
