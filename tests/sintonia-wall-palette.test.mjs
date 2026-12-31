import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
const base = "77bd11da8081944a23f1397c1373ab7892d498ce",
  git = (...a) => execFileSync("git", a, { encoding: "utf8" }).trim();
test("paleta de parede e arte interruptor/cancela limitadas; restante preservado", () => {
  for (const line of git("ls-tree", "-r", base, "--", "dist").split("\n")) {
    const [meta, path] = line.split("\t");
    if (/assets\/accessories\/(switch|gate)-[01]\.png$/.test(path)) continue;
    if (["dist/sintonia/accessory-art.mjs", "dist/sintonia/accessory-art.css"].includes(path)) {
      const old = git("show", base + ":" + path),
        now = readFileSync(path, "utf8").trim();
      const strip = (s) =>
        s.replace(
          /export function accessoryEdgeIcon[\s\S]*?const cache=new Map\(\);/,
          "const cache=new Map();",
        );
      assert.equal(
        strip(now)
          .replaceAll("#d6e5b1", "#b9cc91")
          .replaceAll("#7d9861", "#587447")
          .replaceAll("#a3bd7b", "#78975a")
          .replaceAll("#92ac70", "#66834e")
          .replaceAll("#bed493", "#98b570"),
        strip(old),
      );
    } else assert.equal(git("hash-object", path), meta.split(" ")[2], path);
  }
});
