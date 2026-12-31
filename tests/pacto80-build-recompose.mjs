import fs from "node:fs";
import { SYMBOL_LEVELS } from "./fixtures/pacto-legacy-levels.mjs";
import { reason } from "./pacto80-reasoning.mjs";
const out = [];
for (const [z, id] of [
  111, 126, 133, 144, 147, 151, 193, 112, 131, 150, 158, 187, 190, 194,
].entries()) {
  const orig = SYMBOL_LEVELS.pacto[id - 1];
  let best = null;
  for (let a = 0; a < 120; a++) {
    let l = structuredClone(orig),
      seed = id * 13001 + a * 719;
    let random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    let free = l.clues.flatMap((v, i) => (v < 0 ? [i] : []));
    for (let i = free.length - 1; i > 0; i--) {
      let j = Math.floor(random() * (i + 1));
      [free[i], free[j]] = [free[j], free[i]];
    }
    let target = z < 7 ? orig.clues.filter((v) => v >= 0).length + 1 + (a % 6) : 24 + (a % 9);
    for (const i of free.slice(0, target - orig.clues.filter((v) => v >= 0).length))
      l.clues[i] = l.solution[i];
    let r = reason(l),
      refs = r.trace.filter((s) => s.kind === "refutation").map((s) => s.chain.length);
    if (
      !r.solved ||
      Math.max(0, ...refs) > 10 ||
      r.maxDepth < 19 ||
      (z < 7 && !r.counts["candidate-group"])
    )
      continue;
    let score = z < 7 ? Math.abs(r.maxDepth - 22) + refs.length * 0.1 : -r.maxDepth;
    if (!best || score < best.score)
      best = {
        level: l,
        sourceId: orig.id,
        score,
        depth: r.maxDepth,
        counts: r.counts,
        clues: target,
      };
  }
  if (best) {
    best.level.id = `pacto-v2-${String(101 + z).padStart(3, "0")}`;
    out.push(best);
    console.log(best.level.id, best.sourceId, best.depth, best.clues, best.counts);
  }
}
fs.writeFileSync("tests/pacto80-build-recompositions.json", JSON.stringify(out, null, 2));
