import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { restoreLightV5File } from "./light-v5-history.mjs";
const m = JSON.parse(
    fs.readFileSync(new URL("./light-v5-authorized-change.json", import.meta.url)),
  ),
  sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
assert.equal(m.baseCommit, "7e99fc3a1bc2f6a1c1eb8791826bbe08fb6fe1a3");
assert.deepEqual(Object.keys(m.files).sort(), [
  "CATALOGO-ATUAL.md",
  "GABARITOS.md",
  "README.md",
  "light-levels.mjs",
]);
for (const [name, c] of Object.entries(m.files)) {
  const now = fs.readFileSync(new URL("../dist/" + name, import.meta.url), "utf8"),
    before = execFileSync("git", ["show", m.baseCommit + ":dist/" + name], {
      encoding: "utf8",
      cwd: new URL("..", import.meta.url),
      maxBuffer: 20000000,
    });
  assert.equal(sha(now), c.afterSha256);
  assert.equal(sha(before), c.beforeSha256);
  assert.equal(restoreLightV5File(name, now), before);
  assert.equal(restoreLightV5File("dist/" + name, Buffer.from(now)).toString(), before);
  assert.equal(restoreLightV5File(name, now + " "), now + " ");
  assert.equal(restoreLightV5File(name, before), before);
}
assert.equal(restoreLightV5File("light-world.mjs", "unapproved bytes"), "unapproved bytes");
console.log("PASS exact v5 data/docs boundary, preserved prior bytes and tamper rejection");
