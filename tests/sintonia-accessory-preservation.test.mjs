import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
const base = "97156d18ef1b8d681ec5376bb1db4b6f5c196601",
  git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
test("somente render Sintonia e inclusão CSS mudam; motores mapas saves animais e outras telas intactos", () => {
  for (const line of git("ls-tree", "-r", base, "--", "dist").split("\n")) {
    const [meta, path] = line.split("\t");
    if (["dist/index.html", "dist/sintonia/ui.mjs"].includes(path)) continue;
    assert.equal(git("hash-object", path), meta.split(" ")[2], path);
  }
  assert.equal(
    readFileSync("dist/index.html", "utf8")
      .replace('<link rel="stylesheet" href="sintonia/accessory-art.css">', "")
      .trim(),
    git("show", base + ":dist/index.html"),
  );
  const now = readFileSync("dist/sintonia/ui.mjs", "utf8"),
    old = git("show", base + ":dist/sintonia/ui.mjs");
  const strip = (s) =>
    s
      .replace(
        "import {accessoryIcon,accessoryEdgeIcon,wallOverlay} from './accessory-art.mjs';\n",
        "",
      )
      .replace(
        /  function renderBoards\(\) \{[\s\S]*?  function renderStatus\(\)/,
        "  function renderStatus()",
      )
      .trim();
  assert.equal(strip(now), strip(old));
  assert(now.includes("${wallOverlay(board)}"));
});
