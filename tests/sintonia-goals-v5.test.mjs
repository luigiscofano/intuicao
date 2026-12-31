import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { CAMPAIGN, CONTENT_REVISION, DIFFICULTIES } from "../dist/sintonia/campaign.mjs";
import { CAMPAIGN as PREVIOUS } from "../dist/sintonia/campaign-v4.mjs";
import {
  initialState,
  transition,
  isWon,
  replay,
  validateLevel,
} from "../dist/sintonia/engine.mjs";
import {
  validateActiveSintoniaLevel,
  removedSintoniaMechanics,
} from "../dist/sintonia/active-rules.mjs";
import {
  generateLevel,
  MECHANICS,
  GENERATOR_VERSION,
  CONTENT_REVISION as GENERATOR_CONTENT,
  antiSpamAudit,
  structuralSignature,
} from "../dist/sintonia/generator.mjs";
import { analyzePurpose, findAvoidingSolution } from "../dist/sintonia/purpose.mjs";
import { FALLBACK_LEVELS, selectCertifiedFallback } from "../dist/sintonia/fallback.mjs";
const changed = new Set([16, 31, 36, 45, 57, 58, 60, 74, 79]);
const banned = ["box", "portal", "delivery", "oneway", "fragile", "selector"];
function check(level) {
  for (const b of level.boards)
    assert(
      ![...(b.plates || []), ...(b.switches || [])].some((p) => p.cell === b.goal),
      "destino separado de botões",
    );
  assert(validateActiveSintoniaLevel(level).valid, level.id);
  assert.deepEqual(removedSintoniaMechanics(level), []);
  assert(replay(level, level.solution).won);
  let s = initialState(level);
  assert(!isWon(level, s));
  for (let i = 0; i < level.solution.length; i++) {
    s = transition(level, s, level.solution[i]).state;
    assert.equal(
      isWon(level, s),
      i === level.solution.length - 1,
      "primeira vitória somente no último comando",
    );
  }
}
test("80 fases e seis faixas,71objetos/IDs exatos,9recompostos sem transferir identidade", () => {
  assert.equal(CONTENT_REVISION, "sintonia-content-5");
  assert.equal(CAMPAIGN.length, 80);
  assert.deepEqual(DIFFICULTIES, [
    "Básico",
    "Aprendiz",
    "Intermediário",
    "Avançado",
    "Mestre",
    "Modo Sábio",
  ]);
  assert.equal(new Set(CAMPAIGN.map((l) => l.id)).size, 80);
  assert.equal(
    new Set(CAMPAIGN.map((l) => structuralSignature(l, { topologyOnly: true }))).size,
    80,
  );
  for (let i = 0; i < 80; i++) {
    const l = CAMPAIGN[i];
    assert.equal(l.number, i + 1);
    assert.equal(l.chapter, Math.floor(i / 15) + 1);
    check(l);
    if (changed.has(i + 1)) {
      assert.equal(l.id, `sintonia80-${String(i + 1).padStart(4, "0")}-v5`);
      assert.equal(l.origin.id, PREVIOUS[i].id);
      assert.deepEqual(
        l.boards.map((b) => b.animal),
        PREVIOUS[i].boards.map((b) => b.animal),
      );
    } else assert.deepEqual(l, PREVIOUS[i]);
  }
  assert.deepEqual(
    [1, 2, 3, 4, 5, 6].map((c) => CAMPAIGN.filter((l) => l.chapter === c).length),
    [15, 15, 15, 15, 15, 5],
  );
});
for (const number of changed)
  test(`Fase${number}: sem atalhos e papéis causalmente necessários`, () => {
    const l = CAMPAIGN[number - 1],
      a = antiSpamAudit(l, { maxMs: 5000, randomRuns: 8 });
    assert.deepEqual(a.singleDirection.winningDirections, []);
    assert.equal(a.sweeps.status, "complete");
    assert.equal(a.sweeps.solves, false);
    assert.deepEqual(a.shortCycles.winningPatterns, []);
    const p = analyzePurpose(l, l.solution),
      queries = [];
    for (const d of p.dependencies)
      for (const c of d.controllers)
        if (c.board !== d.receiverBoard && !queries.some((q) => q.board === c.board))
          queries.push({ type: "helper-participation", board: c.board });
    if (l.mechanics.includes("ice")) queries.push({ type: "event", eventType: "ice" });
    assert(queries.length);
    for (const avoid of queries) {
      const proof = findAvoidingSolution(l, { avoid, maxStates: 90000, maxMs: 10000 });
      assert.equal(proof.status, "unsolvable");
      assert.equal(proof.exhaustive, true);
    }
  });
test("Gerador ativo e banco usam revisão5/gerador4; construtores de caixas/entrega não importados", () => {
  assert.equal(GENERATOR_VERSION, 4);
  assert.equal(GENERATOR_CONTENT, CONTENT_REVISION);
  assert.deepEqual(
    MECHANICS.map((m) => m.id),
    ["walls", "plate", "switch", "key", "ice", "alternate", "handoff", "and"],
  );
  const source = fs.readFileSync(
    new URL("../dist/sintonia/generator.mjs", import.meta.url),
    "utf8",
  );
  assert(!/import[^\n]+(?:box-design|delivery-design)/.test(source));
  assert.equal(FALLBACK_LEVELS.length, 36);
  for (const l of FALLBACK_LEVELS) {
    check(l);
    assert.equal(l.contentRevision, CONTENT_REVISION);
    assert.equal(l.generatorVersion, GENERATOR_VERSION);
    assert(l.id.startsWith("sintonia-fallback-v5-"));
  }
});
test("Opções forçadas não reintroduzem caixas,portais,setas,pontes,entrega ou seletores;AND2 rejeitado", () => {
  for (const fn of [generateLevel, selectCertifiedFallback]) {
    for (const id of banned) {
      assert.throws(() => fn("forced", { animals: 2, profile: { primary: id } }), {
        code: "REMOVED_MECHANIC",
      });
      assert.throws(
        () => fn("forced", { animals: 3, profile: { primary: "plate", secondary: id } }),
        { code: "REMOVED_MECHANIC" },
      );
    }
    assert.throws(() => fn("and2", { animals: 2, profile: { primary: "and" } }), {
      code: "AND_REQUIRES_THREE_ANIMALS",
    });
  }
});
test("72pedidos SemParar de todas faixas/contagens, inclusive orçamento curto e fallback", () => {
  let generated = 0,
    fallback = 0;
  for (let difficulty = 0; difficulty < 6; difficulty++)
    for (const animals of [2, 3, 4])
      for (let run = 0; run < 4; run++) {
        const options = {
            difficulty,
            animals,
            maxStates: 12000,
            maxMs: 150,
            learnedMechanics: MECHANICS.map((m) => m.id),
          },
          seed = `active-v5-test:${difficulty}:${animals}:${run}`;
        let result;
        try {
          result = generateLevel(seed, options);
          generated++;
        } catch (e) {
          assert(["GENERATION_TIMEOUT", "GENERATION_BUDGET"].includes(e.code));
          result = selectCertifiedFallback(seed, options);
          fallback++;
        }
        check(result.level);
        assert.equal(result.level.boards.length, animals);
        assert.equal(result.level.contentRevision, CONTENT_REVISION);
        const safe = selectCertifiedFallback(seed, {
          difficulty,
          animals,
          learnedMechanics: ["walls", ...banned],
        });
        check(safe.level);
        assert.equal(safe.level.boards.length, animals);
      }
  console.log({ generated, fallback });
});
test("Motor histórico continua lendo arquivo removido, guard ativo recusa", () => {
  const legacy = PREVIOUS[15];
  assert(validateLevel(legacy).valid);
  assert(replay(legacy, legacy.solution).won);
  assert.equal(validateActiveSintoniaLevel(legacy).valid, false);
});
