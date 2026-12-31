import fs from "node:fs";
import { applyAngles } from "./reflexos80-independent.mjs";
import { traceLightWorld } from "../dist/light-world.mjs";
const old = JSON.parse(fs.readFileSync("dist/development/reflexos80/records.json"));
const route = (w) =>
  JSON.stringify(
    w.rays.map((r) => [
      r.status,
      r.reflections.map((p) => p.objectIndex),
      r.teleports.map((p) => p.portalId),
    ]),
  );
for (const f of process.argv.slice(2)) {
  const rows = JSON.parse(fs.readFileSync(f));
  for (const x of rows) {
    const l = x.level ?? x.best?.record.level ?? x.candidate?.level;
    if (!l) {
      console.log("unknownshape", Object.keys(x));
      continue;
    }
    const r = old[(x.number ?? x.n ?? l.number) - 1],
      diff = [];
    for (const c of r.cases) {
      if (c.expectedStatus !== "target") continue;
      let a = applyAngles(r.level, c.angles),
        b = applyAngles(l, c.angles);
      if (c.sourceIndices) {
        a.sources = c.sourceIndices.map((i) => a.sources[i]);
        b.sources = c.sourceIndices.map((i) => b.sources[i]);
      }
      if (route(traceLightWorld(a)) !== route(traceLightWorld(b))) diff.push(c.id);
    }
    console.log(l.number, diff.length ? diff : "all-winning-itineraries-preserved");
  }
}
