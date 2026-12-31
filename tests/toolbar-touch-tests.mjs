import { restoreBoardToolbarFile } from "./board-toolbar-history.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";
import { restoreToolbarTouchFile } from "./toolbar-touch-history.mjs";
const m = JSON.parse(
    fs.readFileSync(new URL("./toolbar-touch-authorized-change.json", import.meta.url)),
  ),
  css = restoreBoardToolbarFile(
    "style.css",
    fs.readFileSync(new URL("../dist/style.css", import.meta.url), "utf8"),
  ),
  sha = (x) => crypto.createHash("sha256").update(x).digest("hex");
assert.equal(sha(css), m.afterSha256);
const prior = restoreToolbarTouchFile("style.css", css);
assert.equal(sha(prior), m.beforeSha256);
assert.equal(prior + m.append, css);
assert.equal(restoreToolbarTouchFile("style.css", prior), prior);
assert.match(
  m.append,
  /^\/\*[^\n]+\*\/\n\.stage-top>\.stage-tools>#toggle-controls\{min-height:44px!important\}\n$/,
);
assert.notEqual(sha(restoreToolbarTouchFile("style.css", css + " ")), m.beforeSha256);
console.log(
  "PASS exact one-selector height fix for original advanced control; published 537844 source retained, no wrap/map changes.",
);
