import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { BROTO_MAPS } from "../dist/broto/maps.mjs";
import { CERCO_MAPS } from "../dist/cerco/maps.mjs";
const base = "2ea5c56c331ac77ded196b6c23b5b0563df19d99",
  git = (a) => execFileSync("git", a, { cwd: new URL("..", import.meta.url), encoding: "utf8" }),
  read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
test("all existing production except two local CSS files is byte-identical including map catalogs and engines", () => {
  const allowed = new Set(["dist/broto/ui.css", "dist/cerco/ui.css"]);
  let n = 0;
  for (const line of git(["ls-tree", "-r", base, "--", "dist"]).trim().split("\n")) {
    const [meta, path] = line.split("\t");
    if (allowed.has(path)) continue;
    assert.equal(git(["hash-object", "--", path]).trim(), meta.split(" ")[2], path);
    n++;
  }
  assert(n > 100);
});
test("seven semantic map buttons replace only map dropdowns while configuration controls remain", () => {
  for (const [g, p, catalog] of [
    ["broto", "b", BROTO_MAPS],
    ["cerco", "ce", CERCO_MAPS],
  ]) {
    assert.equal(catalog.length, 7);
    const ui = read(`dist/${g}/ui.mjs`);
    assert(ui.includes(`id="${p}-map-cards"`));
    assert(ui.includes(`data-${p}-map=`));
    assert(ui.includes("aria-pressed="));
    assert(!ui.includes(`<select id="${p}-map">`));
    assert(ui.includes(`id="${p}-mode"`));
    assert(ui.includes(`id="${p}-start"`));
    assert(ui.includes(`id="${p}-map-preview"`));
    assert(ui.includes(".description"));
    if (g === "cerco") {
      assert(ui.includes('id="ce-difficulty"'));
      assert(ui.includes('id="ce-mascot-'));
    }
  }
});
test("map cards use a bounded miniature and scoped responsive rules, not global button styling", () => {
  for (const [g, p] of [
    ["broto", "b"],
    ["cerco", "ce"],
  ]) {
    const css = read(`dist/${g}/ui.css`);
    assert(css.includes(`#${g} .${p}-map-card`));
    assert(css.includes(`${p}-map-mini`));
    assert(css.includes("72px"));
    assert(!/\n(?:button|select|\.map-card)\s*\{/.test(css));
  }
});
test("full-width frames preserve all CSS except container sizing and responsive column count", () => {
  for (const [g, p] of [
    ["broto", "b"],
    ["cerco", "ce"],
  ]) {
    const path = `dist/${g}/ui.css`,
      before = git(["show", `${base}:${path}`]),
      after = read(path),
      strip = (s) =>
        s
          .replace(new RegExp(`#${g} \\.${p}-map-setup\\{[^}]*\\}`, "g"), "")
          .replace(new RegExp(`#${g} \\.${p}-map-cards\\{[^}]*\\}`, "g"), "");
    assert.equal(strip(after), strip(before));
    assert(after.includes("max-width:none;width:100%;box-sizing:border-box"));
    assert(after.includes("repeat(auto-fit,minmax(125px,1fr))"));
  }
});
