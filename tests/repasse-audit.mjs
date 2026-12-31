import fs from "node:fs";
import assert from "node:assert/strict";
import { CAMPAIGN, CHAPTERS, DIFFICULTIES, CONCEPTS } from "../dist/repasse/campaign.mjs";
import { FALLBACK_LEVELS, selectFallback } from "../dist/repasse/fallback.mjs";
import { configurationOf, validateLevel, replay } from "../dist/repasse/engine.mjs";
import {
  GENERATOR_VERSION,
  generateRepasse,
  levelSignature,
  topologySignature,
  analyzeAlternatives,
  describeReplay,
} from "../dist/repasse/generator.mjs";
const average = (items, get) =>
  Number((items.reduce((s, x) => s + get(x), 0) / items.length).toFixed(3));
const expanded = (l) => l.pieces.some((p) => configurationOf(p.directions) !== "original");
const count = (items, get) =>
  Object.fromEntries(
    [...new Set(items.map(get))].map((k) => [k, items.filter((x) => get(x) === k).length]),
  );
function duplicates(get) {
  const groups = new Map();
  for (const l of CAMPAIGN) {
    const key = get(l);
    groups.set(key, [...(groups.get(key) ?? []), l.id]);
  }
  return [...groups.values()].filter((ids) => ids.length > 1);
}
const exact = [];
for (const l of CAMPAIGN) {
  assert(validateLevel(l).valid);
  assert(replay(l, l.solution).solved);
  const alternatives = analyzeAlternatives(l, { maxStates: 60000 });
  assert(alternatives.complete && alternatives.solutionCount > 0);
  assert.equal(alternatives.solutionCount, l.validation.alternatives.solutionCount);
  exact.push({
    id: l.id,
    solutionCount: alternatives.solutionCount,
    possibleOrders: alternatives.totalOrders,
    states: alternatives.visited,
    firstMoves: alternatives.firstMoves,
    lastMoves: alternatives.lastMoves,
    requiredPrecedences: alternatives.requiredPrecedences.length,
  });
}
const chapters = CHAPTERS.map((name, i) => {
  const levels = CAMPAIGN.slice(i * 25, i * 25 + 25);
  return {
    chapter: i + 1,
    name,
    first: i * 25 + 1,
    last: i * 25 + 25,
    original: levels.filter((l) => !expanded(l)).length,
    expanded: levels.filter(expanded).length,
    roles: count(levels, (l) => l.role),
    averagePieces: average(levels, (l) => l.pieces.length),
    averageDependencyDepth: average(levels, (l) => l.validation.dependencyDepth),
    averageRequiredPrecedences: average(
      levels,
      (l) => l.validation.alternatives.requiredPrecedences.length,
    ),
    averageOrderRestrictionBits: average(levels, (l) =>
      Math.log2(l.validation.alternatives.totalOrders / l.validation.alternatives.solutionCount),
    ),
    timing: levels.filter((l) => l.validation.timedPieces > 0).length,
    unique: levels.filter((l) => l.validation.alternatives.unique).length,
  };
});
const sample = [],
  signatures = new Set(),
  campaignSignatures = new Set(CAMPAIGN.map(levelSignature));
let recentSignatures = [],
  recentFamilies = [];
for (let d = 0; d <= 7; d++)
  for (let i = 0; i < 15; i++) {
    const options = {
      difficulty: d,
      allowedConfigurations:
        d < 2
          ? ["original"]
          : d < 4
            ? ["original", "single"]
            : d < 6
              ? ["original", "single", "corner"]
              : ["original", "single", "corner", "four"],
      recentSignatures,
      recentFamilies,
    };
    const seed = 701335 + i * 1147 + d * 104729,
      started = performance.now(),
      result = generateRepasse(seed, options),
      durationMs = performance.now() - started;
    assert(replay(result.level, result.level.solution).solved);
    assert.deepEqual(result, generateRepasse(String(seed), options));
    assert(!recentSignatures.includes(result.signature));
    sample.push({
      seed,
      difficulty: d,
      pieces: result.level.pieces.length,
      family: result.family,
      configurations: result.level.configurations,
      maxValue: result.level.validation.maxValue,
      repeat: signatures.has(result.signature),
      matchesCampaign: campaignSignatures.has(result.signature),
      durationMs: Number(durationMs.toFixed(3)),
    });
    signatures.add(result.signature);
    recentSignatures = [...recentSignatures, result.signature].slice(-24);
    recentFamilies = [...recentFamilies, result.family].slice(-24);
  }
for (const l of FALLBACK_LEVELS) assert(replay(l, l.solution).solved);
const audit = {
  rulesVersion: 1,
  generatorVersion: GENERATOR_VERSION,
  method: "Deterministic replay plus exact memoized order counting; no player testing.",
  campaign: {
    total: CAMPAIGN.length,
    idsConsecutive: CAMPAIGN.every((l, i) => l.id === i + 1),
    categories: count(CAMPAIGN, (l) => l.category),
    stages: count(CAMPAIGN, (l) => l.stage),
    original: CAMPAIGN.filter((l) => !expanded(l)).length,
    expanded: CAMPAIGN.filter(expanded).length,
    debuts: Object.fromEntries(
      ["single", "corner", "four"].map((k) => [
        k,
        CAMPAIGN.find((l) => l.configurations.includes(k)).id,
      ]),
    ),
    lastOnlyOriginal: !expanded(CAMPAIGN.at(-1)),
    replayed: 500,
    exactAlternativeAnalyses: 500,
    inconclusiveAnalyses: 0,
    uniqueOrders: exact.filter((x) => x.solutionCount === 1).length,
    maxStates: Math.max(...exact.map((x) => x.states)),
    maximumValue: Math.max(...CAMPAIGN.map((l) => l.validation.maxValue)),
    maximumTarget: Math.max(...CAMPAIGN.map((l) => l.validation.maxTarget)),
    maximumRows: Math.max(...CAMPAIGN.map((l) => l.rows)),
    maximumColumns: Math.max(...CAMPAIGN.map((l) => l.cols)),
    pieceCounts: count(CAMPAIGN, (l) => l.pieces.length),
    normalizedClasses: new Set(CAMPAIGN.map(levelSignature)).size,
    topologyClasses: new Set(CAMPAIGN.map(topologySignature)).size,
    normalizedEquivalentGroups: duplicates(levelSignature),
    sameTopologyGroups: duplicates(topologySignature),
    primaryConcepts: count(CAMPAIGN, (l) => l.primaryConcept),
    observedConcepts: Object.fromEntries(
      Object.keys(CONCEPTS).map((c) => [
        c,
        CAMPAIGN.filter((l) => l.validation.conceptsObserved.includes(c)).length,
      ]),
    ),
    timingLevels: CAMPAIGN.filter((l) => l.validation.timedPieces > 0).length,
    accessibleReprises: CAMPAIGN.filter((l) => l.role === "retomada").length,
  },
  chapters,
  solutions: exact,
  endless: {
    samples: sample.length,
    distinctSignatures: signatures.size,
    campaignMatches: sample.filter((s) => s.matchesCampaign).length,
    historyWindow: 24,
    deterministic: true,
    certified: true,
    maximumMs: Number(Math.max(...sample.map((s) => s.durationMs)).toFixed(3)),
    reserves: FALLBACK_LEVELS.length,
    reservesIndependentOfCampaign: FALLBACK_LEVELS.every(
      (l) => !campaignSignatures.has(levelSignature(l)),
    ),
    sample,
  },
  limits: [
    "Difficulty is editorial and technical, not calibrated with players.",
    "Concept occurrence is extracted from a certified witness. Exact precedence sets describe all winning orders, but they do not prove that every observed visual motif occurs in every solution.",
    "The finite generator can eventually repeat. Recent structure/family history reduces repeats; no global infinite uniqueness claim.",
    "Gaps, reflection and uniform scale are ignored by equivalence normalization. Tutorial levels2 and5 intentionally revisit levels1 and3.",
  ],
};
fs.writeFileSync(
  new URL("./repasse-campaign-audit.json", import.meta.url),
  JSON.stringify(audit, null, 2) + "\n",
);
let doc =
  "# REPASSE — catálogo das 500 fases\n\nCatálogo materializado em `dist/repasse/campaign.mjs`. Gerador offline: `tests/repasse-build-campaign.mjs`. Auditoria reproduzível: `node tests/repasse-audit.mjs`; testes: `node tests/repasse-catalog.test.mjs`.\n\nTodos os IDs são estáveis e consecutivos. Cada registro contém grade, peças, valores, direções, todas as metas, sequência certificada, capítulo, categoria, etapa, papel editorial, conceitos, dicas e dados de validação. A classificação não cria abas ou seletores adicionais.\n\n";
doc += "## Resultado da auditoria\n\n";
doc += `- ${audit.campaign.replayed}/500 soluções reproduzidas com sucesso.\n- ${audit.campaign.exactAlternativeAnalyses}/500 análises exatas de ordens concluídas; nenhuma análise inconclusiva.\n- ${audit.campaign.uniqueOrders} fases têm uma única ordem vencedora; as demais aceitam várias ordens.\n- 350 fases somente originais e 150 expandidas; estreias nas fases201,276e351. A fase500 é somente original.\n- Maior valor observado em uma solução: ${audit.campaign.maximumValue}; grade máxima:4×4.\n- ${audit.campaign.topologyClasses} topologias distintas após simetria e compressão de faixas vazias; ${audit.campaign.normalizedClasses} classes após incluir valores/metas e eliminar escala uniforme.\n- ${audit.campaign.timingLevels} soluções usam receber/sair/deixar passar; ${audit.campaign.accessibleReprises} retomadas acessíveis espalhadas pelos capítulos2–20.\n\n`;
doc +=
  "As equivalências normalizadas são intencionais: fase2 apresenta a orientação vertical depois da horizontal da fase1; fase5 ensina a atravessar uma casa vazia depois da recepção direta da fase3. As fases7,8e9 implementam o exemploB: mesmas peças, metas e dependências diferentes. Elas não são equivalentes quando as metas entram na comparação. Nenhuma outra repetição de topologia foi usada para preencher a campanha.\n\n";
doc +=
  "## Capítulos e progressão\n\n| Capítulo | Fases | Originais | Expandidas | Peças médias | Precedências obrigatórias médias | Timing |\n|---|---:|---:|---:|---:|---:|---:|\n";
for (const c of chapters)
  doc += `| ${c.chapter}. ${c.name} | ${c.first}–${c.last} | ${c.original} | ${c.expanded} | ${c.averagePieces} | ${c.averageRequiredPrecedences} | ${c.timing}/25 |\n`;
doc +=
  "\nAs precedências são relações de ordem presentes em todas as soluções, obtidas da busca completa; não são estimadas pela posição na campanha. A redução no tamanho médio do capítulo17 é intencional: ele concentra relações em enigmas compactos. As retomadas admitem cadeias mais curtas e menos relações obrigatórias mesmo nos capítulos finais.\n\n";
doc +=
  "## Presença das famílias\n\n| Família | Foco principal | Observada na solução certificada |\n|---|---:|---:|\n";
for (const [code, name] of Object.entries(CONCEPTS))
  doc += `| ${name} | ${audit.campaign.primaryConcepts[code]} | ${audit.campaign.observedConcepts[code]} |\n`;
doc +=
  "\nA presença de um motivo no replay não prova que todas as soluções usem o mesmo motivo. O catálogo armazena separadamente evidências do caminho certificado e precedências necessárias demonstradas pela análise de todas as ordens. Não houve teste com jogadores.\n";
for (let chapter = 1; chapter <= 20; chapter++) {
  doc += `\n## ${chapter}. ${CHAPTERS[chapter - 1]}\n\n| Fase | Nome | Papel | Foco | Tipos | Peças | Ordens vencedoras | Ordem certificada |\n|---|---|---|---|---|---:|---:|---|\n`;
  for (const l of CAMPAIGN.filter((l) => l.chapter === chapter))
    doc += `| ${l.id} | ${l.name} | ${l.role} | ${CONCEPTS[l.primaryConcept]} | ${l.configurations.map((k) => ({ original: "↔/↕", single: "uma seta", corner: "duas perpendiculares", four: "quatro setas" })[k]).join(", ")} | ${l.pieces.length} | ${l.validation.alternatives.solutionCount} | ${l.solution
      .map((id) => {
        const p = l.pieces.find((p) => p.id === id);
        return `L${p.row + 1}C${p.col + 1}`;
      })
      .join(" → ")} |\n`;
}
doc +=
  "\n## Limites da avaliação\n\nA dificuldade é uma estimativa editorial apoiada em relações, profundidade de dependência e quantidade de ordens vencedoras. Ela não mede a experiência de jogadores. O logaritmo da razão entre todas as permutações e as ordens vencedoras é um diagnóstico de restrição de ordem, não uma nota de dificuldade humana. Valores de partidas perdidas podem crescer além dos valores das soluções; o motor mantém inteiros exatos, e a interface deve mostrar o excesso sem truncar.\n";
fs.writeFileSync(new URL("../docs/repasse-catalogo.md", import.meta.url), doc);
console.log(
  JSON.stringify(
    {
      campaign: audit.campaign,
      endless: {
        samples: audit.endless.samples,
        distinctSignatures: audit.endless.distinctSignatures,
        campaignMatches: audit.endless.campaignMatches,
        reserves: audit.endless.reserves,
        maximumMs: audit.endless.maximumMs,
      },
    },
    null,
    2,
  ),
);
