import fs from "node:fs";
import { SYMBOL_LEVELS } from "./fixtures/pacto-legacy-levels.mjs";
import { reason } from "./pacto80-reasoning.mjs";
let candidates = [];
for (let id = 100; id < 200; id++) {
  const orig = SYMBOL_LEVELS.pacto[id],
    r = reason(orig);
  let d = orig.clues.map((v) => (v < 0 ? [0, 1, 2, 3] : [v]));
  for (const s of r.trace) {
    if (s.kind === "refutation") {
      const clues = d.map((x) => (x.length === 1 ? x[0] : -1)),
        n = clues.filter((v) => v >= 0).length;
      if (n >= 32 && n <= 45) {
        const level = { ...orig, clues },
          a = reason(level),
          refs = a.trace.filter((s) => s.kind === "refutation").map((s) => s.chain.length);
        if (a.solved && refs.length && Math.max(...refs) <= 10 && a.maxDepth >= 11)
          candidates.push({ level, sourceId: orig.id, depth: a.maxDepth, clues: n, refs });
      }
    }
    d[s.cell] = s.after;
  }
}
candidates.sort((a, b) => b.depth - a.depth || b.clues - a.clues);
const chosen = [];
for (const c of candidates)
  if (!chosen.some((x) => x.sourceId === c.sourceId) && chosen.length < 3) {
    c.level.id = `pacto-v2-${201 + chosen.length}`;
    chosen.push(c);
  }
fs.writeFileSync("tests/pacto80-build-compact.json", JSON.stringify(chosen, null, 2));
console.log(chosen.map(({ level, ...x }) => ({ id: level.id, ...x })));
