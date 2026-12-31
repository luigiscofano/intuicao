import assert from "node:assert/strict";
import test from "node:test";
import { sameRuntime } from "../scripts/code-equivalence.mjs";

test("aceita formatação sem alterar ordem, valores ou estrutura de JavaScript", () => {
  assert(
    sameRuntime(
      `const f=(a)=>{return a+1}`,
      `const f = (a) => {\n  return a + 1;\n};`,
      "app.mjs",
    ),
  );
  assert(
    !sameRuntime("const f = a => a + 1;", "const f = a => a - 1;", "app.mjs"),
  );
  assert(!sameRuntime("a(); b();", "b(); a();", "app.mjs"));
});

test("preserva caracteres exatos do HTML e a coerção de cada interpolação", () => {
  const before = "const html = `<div>${a()}</div><p>${b()}</p>`;";
  assert(
    sameRuntime(
      before,
      "const html = `<div>${a()}</div>` + `<p>${b()}</p>`;",
      "app.mjs",
    ),
  );
  assert(
    !sameRuntime(
      before,
      "const html = `<div>${a()}</div> <p>${b()}</p>`;",
      "app.mjs",
    ),
  );
  assert(
    !sameRuntime(before, "const html = `<div>${a()}</div>` + b();", "app.mjs"),
  );
  assert(
    !sameRuntime(
      "const a=String.raw`\\n`;",
      "const a=String.raw`\\\\n`;",
      "app.mjs",
    ),
  );
  assert(
    sameRuntime(
      'const html="<p>Texto</p>";',
      'const html="<p>" + "Texto</p>";',
      "app.mjs",
    ),
  );
});

test("CSS preserva seletores, valores e sequência da cascata", () => {
  const before = ".card{color:red;background:blue}.card p{color:white}";
  const after =
    ".card {\n  color: red;\n  background: blue;\n}\n.card p { color: white; }";
  assert(sameRuntime(before, after, "style.css"));
  assert(
    !sameRuntime(
      before,
      after.replace("color: red", "color: green"),
      "style.css",
    ),
  );
  assert(!sameRuntime(before, after.replace(".card p", ".cardp"), "style.css"));
  assert(
    !sameRuntime(
      ".card {color:red;color:blue}",
      ".card {color:blue;color:red}",
      "style.css",
    ),
  );
});
