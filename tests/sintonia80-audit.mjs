/** Offline independent 80-level audit. Does not modify playable definitions. */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { CAMPAIGN, DIFFICULTIES } from "../dist/sintonia/campaign.mjs";
import {
  validateLevel,
  replay,
  initialState,
  transition,
  stateKey,
  solveLevel,
  DIRECTIONS,
  isWon,
} from "../dist/sintonia/engine.mjs";
import {
  antiSpamAudit,
  REASONING_FAMILIES,
  structuralSignature,
} from "../dist/sintonia/generator.mjs";
import { auditLevel, summarize, levelFingerprint } from "./sintonia-audit-purpose.mjs";
export const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
export const hash = (v) =>
  createHash("sha256")
    .update(typeof v === "string" ? v : JSON.stringify(v))
    .digest("hex");
export const ENGINE_HASH = "db5503ca8fcff67526cab621be89c472c1afb75b2083b9c69d9f98859fe8eece";
export const INTRO = {
  walls: 1,
  plate: 16,
  switch: 21,
  key: 26,
  box: 34,
  ice: 38,
  portal: 42,
  oneway: 46,
  alternate: 50,
  fragile: 54,
  and: 61,
  selector: 67,
  delivery: 71,
};
export const BUDGET = { maxStates: 100000, maxMs: 30000, maxDepth: 240, maxTotalMs: 300000 };
function offPathChecks(level) {
  const checks = [],
    seen = new Set();
  let state = initialState(level);
  // Only immediate deviations at a box movement or irreversible terrain event.
  // This is deliberately sampled, not a proof of global softlock freedom.
  for (let i = 0; i < level.solution.length; i++) {
    const forward = transition(level, state, level.solution[i]);
    if (
      forward.events.some((e) => ["push", "delivery", "fragile", "oneway"].includes(e.type)) &&
      checks.length < 12
    ) {
      for (const direction of DIRECTIONS) {
        if (direction === level.solution[i]) continue;
        const alternate = transition(level, state, direction);
        if (
          !alternate.changed ||
          isWon(level, alternate.state) ||
          seen.has(stateKey(alternate.state))
        )
          continue;
        seen.add(stateKey(alternate.state));
        const result = solveLevel(level, {
          state: alternate.state,
          maxStates: 4000,
          maxMs: 2000,
          maxDepth: 120,
        });
        checks.push({ afterPrefix: i, direction, stateKey: stateKey(alternate.state), result });
        if (checks.length >= 12) break;
      }
    }
    state = forward.state;
  }
  return {
    scope:
      "At most 12 distinct one-command deviations immediately before certified push/delivery/fragile/oneway events. Not exhaustive reachability or human playtesting.",
    budget: { maxStates: 4000, maxMs: 2000, maxDepth: 120 },
    checks,
  };
}
function panelRecords(level, record) {
  return level.boards.map((b, i) => ({
    index: i,
    id: b.id,
    logicalAnimal: b.animal,
    start: b.start,
    goal: b.goal,
    role:
      level.editorial?.animalRoles?.[i]?.role ??
      level.editorial?.design?.roles?.[i] ??
      level.panelRoles?.[i] ??
      `Coordena o destino ${i + 1} pelo comando compartilhado; movimentos e esperas registrados no testemunho.`,
    resources: Object.fromEntries(
      [
        "plates",
        "switches",
        "keys",
        "selectors",
        "boxes",
        "gates",
        "ice",
        "portals",
        "oneWays",
        "fragile",
      ]
        .filter((k) => b[k]?.length)
        .map((k) => [k, b[k]]),
    ),
    observed: record.witness.boards[i],
    remoteDependencies: record.witness.dependencies.filter(
      (d) => d.receiverBoard === i || d.controllers.some((c) => c.board === i),
    ),
  }));
}
export function run() {
  if (CAMPAIGN.length !== 80) throw Error("Wait for stable 80-level campaign");
  const campaignHash = hash(readFileSync(resolve(ROOT, "dist/sintonia/campaign.mjs"), "utf8"));
  const engineHash = hash(readFileSync(resolve(ROOT, "dist/sintonia/engine.mjs"), "utf8"));
  if (engineHash !== ENGINE_HASH) throw Error("Engine changed");
  mkdirSync(resolve(ROOT, "docs/sintonia80"), { recursive: true });
  const records = [];
  for (const level of CAMPAIGN) {
    const validation = validateLevel(level),
      replayed = replay(level, level.solution);
    if (!validation.valid || !replayed.won) throw Error(`Invalid certificate ${level.number}`);
    const record = auditLevel(level, { budget: BUDGET });
    record.definitionValidation = validation;
    record.certifiedSequence = level.solution;
    record.origin =
      level.origin ?? level.editorial?.origin ?? level.curation ?? level.editorial?.source;
    record.discovery = level.discovery ?? level.editorial?.discovery;
    record.secondaryFamilies = level.secondaryFamilies;
    record.panels = panelRecords(level, record);
    record.objectRoles = {
      perObject: level.editorial?.objectRoles ?? [],
      declared: level.editorial?.design?.structures ?? {},
      observedBoxes: record.witness.boxes,
      controlledGateDependencies: record.witness.dependencies,
    };
    record.antiShortcut = antiSpamAudit(level, { maxMs: 10000, randomRuns: 12 });
    record.offPath = offPathChecks(level);
    record.logicHash = hash({
      boards: level.boards,
      channels: level.channels ?? [],
      initialSwitches: level.initialSwitches ?? {},
      initialSelectors: level.initialSelectors ?? {},
    });
    records.push(record);
    console.log(
      JSON.stringify({
        audited: level.number,
        queries: [...record.ablations, ...record.avoidance].length,
        inconclusive: [...record.ablations, ...record.avoidance].filter(
          (q) => q.result.status === "inconclusive",
        ).length,
        sweep: record.antiShortcut.sweeps,
        cycles: record.antiShortcut.shortCycles.winningPatterns.length,
      }),
    );
  }
  if (campaignHash !== hash(readFileSync(resolve(ROOT, "dist/sintonia/campaign.mjs"), "utf8")))
    throw Error("Campaign changed while auditing");
  const summary = summarize(records),
    report = {
      schemaVersion: 1,
      campaignHash,
      engineHash,
      budget: BUDGET,
      humanPlaytested: false,
      summary,
      progression: {
        tiers: DIFFICULTIES,
        introductions: Object.fromEntries(
          Object.keys(INTRO).map((m) => [m, CAMPAIGN.find((l) => l.mechanics.includes(m))?.number]),
        ),
        firstTrio: CAMPAIGN.find((l) => l.boards.length === 3)?.number,
        firstQuartet: CAMPAIGN.find((l) => l.boards.length === 4)?.number,
        families: [...new Set(CAMPAIGN.map((l) => l.family))],
        expectedFamilies: REASONING_FAMILIES,
        tierCounts: [0, 1, 2, 3, 4, 5].map(
          (d) => CAMPAIGN.filter((l) => l.difficulty === d).length,
        ),
        animalCountsByTier: [0, 1, 2, 3, 4, 5].map((d) =>
          [2, 3, 4].map(
            (a) => CAMPAIGN.filter((l) => l.difficulty === d && l.boards.length === a).length,
          ),
        ),
        topologyCount: new Set(CAMPAIGN.map((l) => structuralSignature(l, { topologyOnly: true })))
          .size,
      },
      levels: records,
    };
  writeFileSync(
    resolve(ROOT, "tests/sintonia80-audit.json"),
    JSON.stringify(report, null, 2) + "\n",
  );
  writeFileSync(
    resolve(ROOT, "docs/sintonia80/80-registros-completos.json"),
    JSON.stringify(report, null, 2) + "\n",
  );
  const lines = [
    "# SINTONIA — 80 níveis: auditoria independente",
    "",
    `80 definições válidas e 80 certificados reproduzidos. Motor SHA-256: \`${engineHash}\`. **Não houve testes humanos.**`,
    "",
    "## Escopo e limites",
    "",
    "Os registros JSON incluem os animais lógicos (não as peles sorteadas), recursos, papéis declarados e observados, sequência certificada, origem, fingerprints, ablações e buscas de evasão. Uma solução observada não prova necessidade. Somente exaustão da busca de evasão prova seu predicado exato; contraexemplos refutam-no. Limites de tempo/estados/profundidade ficam inconclusivos. Remoções podem desconectar mapas e não provam qualidade editorial. Verificação visual e interação de navegador são relatadas separadamente pelo integrador.",
    "",
    `Consultas: ${JSON.stringify(summary.queryStatuses)}. Classes lógicas observadas: ${summary.logicalClasses}; não são uma medida de dificuldade ou garantia de descobertas distintas. Caixas: ${summary.boxes}; remoção comprovadamente inviabiliza: ${summary.necessaryBoxes}; mudanças de direção necessárias: ${summary.necessaryBoxTurns}; liberação após apoio necessária: ${summary.necessarySupportReleases}; reorientação no receptor necessária: ${summary.necessaryRecipientTurns}.`,
    "",
    "## Índice dos 80 certificados",
    "",
    "| Fase | Família | Animais | Origem | Comandos | Evidência / limites |",
    "|---:|---|---:|---|---:|---|",
  ];
  for (const r of records)
    lines.push(
      `| ${r.number} | ${r.family} | ${r.animals} | ${JSON.stringify(r.origin)?.replaceAll("|", "/")} | ${r.certifiedSequence.length} | ${[...r.ablations, ...r.avoidance].filter((q) => q.result.status === "inconclusive").length} consultas inconclusivas; ${r.antiShortcut.shortCycles.winningPatterns.length} ciclos curtos vencedores |`,
    );
  lines.push(
    "",
    "## Diagnóstico de atalhos e impasses",
    "",
    `Varredura vencedora: ${
      records
        .filter((r) => r.antiShortcut.sweeps.solves)
        .map((r) => r.number)
        .join(", ") || "nenhuma"
    }. Varredura inconclusiva: ${
      records
        .filter((r) => r.antiShortcut.sweeps.status === "inconclusive")
        .map((r) => r.number)
        .join(", ") || "nenhuma"
    }. Repetição de direção vencedora: ${
      records
        .filter((r) => r.antiShortcut.singleDirection.winningDirections.length)
        .map((r) => r.number)
        .join(", ") || "nenhuma"
    }.`,
    "",
    "Os ciclos curtos são 40 padrões predefinidos, até 256 comandos, verificando vitória intermediária; ausência não exclui qualquer algoritmo repetitivo. Vencer um problema introdutório desta forma não implica ausência de aprendizagem. As decisões editoriais sobre exceções estão no relatório de curadoria. Os testes de impasse amostram até 12 desvios de um comando por fase imediatamente antes de eventos de objeto/terreno; não cobrem todos os estados alcançáveis. Desfazer continua sendo a recuperação legítima prevista pelo motor.",
    "",
    `Desvios avaliados: ${records.reduce((n, r) => n + r.offPath.checks.length, 0)}; insolúveis por exaustão: ${records.flatMap((r) => r.offPath.checks).filter((c) => c.result.status === "unsolvable").length}; inconclusivos: ${records.flatMap((r) => r.offPath.checks).filter((c) => c.result.status === "inconclusive").length}.`,
    "",
    "## Reprodução",
    "",
    "`node tests/sintonia80-audit.mjs` e `node --test tests/sintonia80-audit.test.mjs`. Os registros históricos de 500 fases permanecem como documentação histórica; este é o relatório dos 80 atuais.",
    "",
  );
  writeFileSync(resolve(ROOT, "docs/sintonia80/relatorio-independente.md"), lines.join("\n"));
  console.log(JSON.stringify({ done: true, summary }));
  return report;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) run();
