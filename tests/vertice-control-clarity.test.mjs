import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const root = new URL("..", import.meta.url),
  read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8"),
  git = (a) => execFileSync("git", a, { cwd: root, encoding: "utf8" }),
  base = "4423bc252a85d4a06e44ee4522c071915872a9ff";
test("all prior production files except two VÉRTICE presentation files remain exact", () => {
  const allowed = new Set(["dist/vertice/ui.mjs", "dist/vertice/ui.css"]);
  let count = 0;
  for (const line of git(["ls-tree", "-r", base, "--", "dist"]).trim().split("\n")) {
    const [meta, path] = line.split("\t");
    if (allowed.has(path)) continue;
    assert.equal(git(["hash-object", "--", path]).trim(), meta.split(" ")[2], path);
    count++;
  }
  assert(count > 100);
});
test("empty point markup explicitly identifies both owners and dispute without adding a piece", () => {
  const ui = read("dist/vertice/ui.mjs"),
    fn = ui.slice(ui.indexOf("function pointMarkup"), ui.indexOf("const retryIcon")),
    render = new Function("marks", fn + ";return pointMarkup;")(["●", "◆"]);
  for (const owner of [0, 1]) {
    const result = render(owner);
    assert(result.includes(`ve-player-${owner}`));
    assert(result.includes(`J${owner + 1}`));
    assert(result.includes("ve-control-badge"));
    assert(!/image|svg|mascot|ve-piece/.test(result));
  }
  assert(render("disputed").includes("Disputa"));
  assert(!render("neutral").includes("ve-control-badge"));
  assert(!render("neutral").includes("J1"));
  assert(ui.includes("J1 e J2 indicam quem controla cada ponto branco"));
});
test("rings keep white empty center, stronger boundary and bounded responsive labels", () => {
  const css = read("dist/vertice/ui.css");
  assert.match(
    css,
    /\.ve-empty\.ve-controlled\{[^}]*border:3px solid var\(--ve-ink\);background:#fff/,
  );
  assert.match(css, /\.ve-empty\.ve-disputed\{[^}]*background:#fff/);
  assert.match(css, /\.ve-control-badge\{/);
  assert(css.includes(".ve-control-help"));
  assert(css.includes("@media(max-width:500px)"));
});
test("logic, listeners, animal rendering and save flow inside UI are unchanged", () => {
  const old = git(["show", base + ":dist/vertice/ui.mjs"]),
    now = read("dist/vertice/ui.mjs");
  const normalize = (s) =>
    s
      .replace(
        /function pointMarkup\(control\)\{[^\n]+/,
        "function pointMarkup(control){/* local presentation */}",
      )
      .replace(
        / <span class="ve-control-help">J1 e J2 indicam quem controla cada ponto branco; disputa não pontua\.<\/span>/,
        "",
      );
  assert.equal(normalize(now), normalize(old));
});
