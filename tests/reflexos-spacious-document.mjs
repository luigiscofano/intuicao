import fs from "node:fs";
const records = JSON.parse(fs.readFileSync("dist/development/reflexos-spacious/records.json")),
  audit = JSON.parse(fs.readFileSync("tests/reflexos-spacious-physics.json"));
const beforeSpace = JSON.parse(
    fs.readFileSync("tests/reflexos-spacious-space-baseline.json"),
  ).levels,
  afterSpace = JSON.parse(fs.readFileSync("tests/reflexos-spacious-space-final.json")).levels;
const concepts = [
  "",
  "última curva",
  "alvo nas costas",
  "duas janelas",
  "falsa simetria",
  "feixe já certo que precisa ser revisto",
  "uma decisão puxa três",
  "tabuleiro quase sem paredes",
  "troca de lados",
  "salto invisível",
  "portal escolhido pela utilidade da saída",
  "problema em outra sala",
  "sair para voltar",
  "arquipélago",
  "quatro decisões",
  "hipótese contraditória",
  "detalhe que muda as dependências",
];
const full = records.map((r, i) => ({
  ...r,
  conceptNames: {
    primary: concepts[r.editorial.primaryConcept],
    combined: r.editorial.complementaryConcepts.map((c) => concepts[c]),
  },
  certificate: audit.levels[i],
  objectSpacing: {
    before: {
      initial: beforeSpace[i].initial.minimum,
      reference: beforeSpace[i].reference.minimum,
      overlapInitial: beforeSpace[i].initial.overlapPairs.length,
      overlapReference: beforeSpace[i].reference.overlapPairs.length,
    },
    after: {
      initial: afterSpace[i].initial.minimum,
      reference: afterSpace[i].reference.minimum,
      perturb: afterSpace[i].perturbations.minimum,
      overlapInitial: afterSpace[i].initial.overlapPairs.length,
      overlapReference: afterSpace[i].reference.overlapPairs.length,
    },
  },
}));
fs.writeFileSync(
  "docs/reflexos-spacious/80-registros-completos.json",
  JSON.stringify(full, null, 2),
);
fs.writeFileSync(
  "docs/reflexos-spacious/80-definicoes-jogaveis.json",
  JSON.stringify(
    records.map((r) => r.level),
    null,
    2,
  ),
);
const fields = [
  "número",
  "ID",
  "faixa",
  "descoberta lógica",
  "recursos",
  "conceito principal",
  "conceitos combinados",
  "padrão principal",
  "padrões combinados",
  "núcleo de decisões",
  "origem",
  "solução graus",
  "contraprova de conflito",
  "alternativa plausível e falha",
  "dependências",
  "justificativa lógica da faixa",
  "espelho compartilhado",
  "menor incidência superfície referência",
  "folgas referência",
  "perturbações ±0.5°",
  "piores folgas nas perturbações",
  "alternativas finitas",
  "validação",
  "exceção20a30",
  "espaço visual antes/depois",
  "parede adicional e contraprova",
];
const rows = full.map((r) => {
  const a = r.certificate,
    e = r.editorial;
  return [
    r.level.number,
    r.level.id,
    e.band,
    e.centralDeduction,
    e.resources,
    r.conceptNames.primary,
    r.conceptNames.combined,
    e.primaryPattern,
    e.combinedPatterns,
    e.decisionKernel,
    r.origin,
    r.level.solution,
    a.witnesses.map((w) => ({
      caseId: w.caseId,
      angles: w.angles,
      individual: w.individualStatuses,
      joint: w.jointStatus,
      collisions: w.collisions,
    })),
    e.plausibleFailure,
    e.dependencies,
    e.difficultyRationale,
    a.metrics.shared,
    a.metrics.minIncidence,
    {
      end: a.metrics.minMirrorEndpointMargin,
      wall: a.metrics.minWallClearance,
      target: a.metrics.minTargetTransverseMargin,
      portal: a.metrics.minPortalTransverseMargin,
      color: a.metrics.minDifferentColorPathDistance,
    },
    {
      tests: a.perturbation.tests,
      failures: a.perturbation.failures,
      topologyChanges: a.perturbation.topologyChanges,
    },
    a.perturbation.minima,
    a.knownAlternatives,
    { reference: a.referenceStatus, initial: a.initialStatus, issues: a.issues },
    "nenhuma",
    r.objectSpacing,
    r.wallPurposeCertificate ?? null,
  ];
});
const cell = (v) =>
  '"' + (typeof v === "object" ? JSON.stringify(v) : String(v ?? "")).replaceAll('"', '""') + '"';
fs.writeFileSync(
  "docs/reflexos-spacious/80-registros-tabela.csv",
  "\uFEFF" + [fields, ...rows].map((row) => row.map(cell).join(";")).join("\n"),
);
const short = records.map((r, i) => ({
  number: i + 1,
  id: r.level.id,
  band: r.editorial.band,
  concept: r.conceptNames ?? concepts[r.editorial.primaryConcept],
  discovery: r.editorial.centralDeduction,
  solution: r.level.solution,
  minimumIncidence: audit.levels[i].metrics.minIncidence,
}));
fs.writeFileSync(
  "docs/reflexos-spacious/indice-80.md",
  "# REFLEXOS — índice dos 80 desafios\n\n|Nº|ID|Faixa|Conceito|Incidência mínima|\n|---|---|---|---|---|\n" +
    short
      .map((r) => `|${r.number}|${r.id}|${r.band}|${r.concept}|${r.minimumIncidence.toFixed(2)}°|`)
      .join("\n") +
    "\n\nAs soluções, contraprovas completas, contatos compartilhados, folgas e análises lógicas constam na tabela CSV e nos 80 registros JSON.\n",
);
console.log(JSON.stringify({ documented: full.length, csvRows: rows.length }));
