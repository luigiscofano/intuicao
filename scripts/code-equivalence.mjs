import { parse } from "acorn";
import postcss from "postcss";

/** Compara verbatim os fragmentos dos templates, inclusive escapes e espaços. */
function templateParts(node) {
  if (node.type === "TemplateLiteral") {
    return {
      quasis: node.quasis.map((q) => ({ ...q.value })),
      expressions: node.expressions,
    };
  }
  if (node.type !== "BinaryExpression" || node.operator !== "+") return null;
  const left = templateParts(node.left);
  const right = templateParts(node.right);
  if (!left || !right) return null;
  const last = left.quasis.at(-1);
  const first = right.quasis[0];
  return {
    quasis: [
      ...left.quasis.slice(0, -1),
      { raw: last.raw + first.raw, cooked: last.cooked + first.cooked },
      ...right.quasis.slice(1),
    ],
    expressions: [...left.expressions, ...right.expressions],
  };
}

function constantString(node) {
  if (node.type === "Literal" && typeof node.value === "string")
    return node.value;
  if (node.type !== "BinaryExpression" || node.operator !== "+") return null;
  const left = constantString(node.left);
  const right = constantString(node.right);
  return left === null || right === null ? null : left + right;
}

/**
 * Ignora coordenadas do texto e a notação equivalente de literais simples.
 * Apenas a concatenação de strings primitivas é reunida. Uma expressão dentro de
 * template continua sujeita à mesma coerção e à mesma ordem de avaliação, e os
 * valores raw/cooked permanecem comparáveis. Templates marcados não são reunidos.
 */
function canonicalNode(node, tagged = false) {
  if (node === null || typeof node !== "object") {
    return typeof node === "bigint" ? `${node}n` : node;
  }
  if (Array.isArray(node)) return node.map((child) => canonicalNode(child));
  if (!tagged && node.type === "BinaryExpression" && node.operator === "+") {
    const value = constantString(node);
    if (value !== null) return { type: "Literal", value };
  }
  if (
    !tagged &&
    (node.type === "TemplateLiteral" || node.type === "BinaryExpression")
  ) {
    const parts = templateParts(node);
    if (parts) {
      return {
        type: "TemplateLiteral",
        quasis: parts.quasis,
        expressions: parts.expressions.map((expression) =>
          canonicalNode(expression),
        ),
      };
    }
  }
  const result = {};
  for (const [key, value] of Object.entries(node)) {
    if (["start", "end", "loc"].includes(key)) continue;
    if (node.type === "Literal" && key === "raw") continue;
    result[key] = canonicalNode(
      value,
      node.type === "TaggedTemplateExpression" && key === "quasi",
    );
  }
  return result;
}

function canonicalCSS(source) {
  function canonical(node) {
    if (node.type === "comment") return null;
    const result = { type: node.type };
    for (const key of [
      "name",
      "params",
      "selector",
      "prop",
      "value",
      "important",
    ]) {
      if (node[key] !== undefined) result[key] = node[key];
    }
    // O espaço inicial pode integrar o valor de uma propriedade personalizada.
    if (node.type === "decl" && node.prop.startsWith("--")) {
      result.customSpacing = node.raws.between;
    }
    if (node.nodes) result.nodes = node.nodes.map(canonical).filter(Boolean);
    return result;
  }
  return JSON.stringify(canonical(postcss.parse(source)));
}

export function canonicalSource(source, path) {
  if (path.endsWith(".css")) return canonicalCSS(source);
  const tree = parse(source, {
    ecmaVersion: "latest",
    sourceType: path.endsWith(".mjs") ? "module" : "script",
  });
  return JSON.stringify(canonicalNode(tree));
}

export function sameRuntime(before, after, path) {
  return canonicalSource(before, path) === canonicalSource(after, path);
}
