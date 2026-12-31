import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
const base = "44d271439d30f61b4632e3096275f6d13015bd70",
  git = (...a) => execFileSync("git", a, { encoding: "utf8" }).trim();
test("somente quatro arquivos de apresentação autorizados mudaram", () => {
  const allowed = new Set([
    "dist/sintonia/ui.css",
    "dist/cut-emphasis.css",
    "dist/index.html",
    "dist/app.mjs",
  ]);
  for (const line of git("ls-tree", "-r", base, "--", "dist").split("\n")) {
    const [m, p] = line.split("\t");
    if (allowed.has(p)) continue;
    assert.equal(git("hash-object", p), m.split(" ")[2], p);
  }
});
test("lógica do aplicativo intacta exceto realocação visual do medidor", () => {
  const old = execFileSync("git", ["show", base + ":dist/app.mjs"], { encoding: "utf8" });
  const now = readFileSync("dist/app.mjs", "utf8");
  assert.equal(
    now.replace(/\n \/\/ A leitura do corte acompanha[\s\S]*?\n\n(?= renderEndlessPanel)/, ""),
    old.replace("function render(){\n renderEndlessPanel", "function render(){ renderEndlessPanel"),
  );
});
test("linha de estado estável e sem corte de texto", () => {
  const s = readFileSync("dist/sintonia/ui.css", "utf8");
  assert.match(s, /grid-template-rows:auto 14px/);
  assert.match(s, /height:14px;line-height:14px;font-weight:750;white-space:nowrap/);
});
