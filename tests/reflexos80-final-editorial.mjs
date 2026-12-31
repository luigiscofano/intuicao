import fs from "node:fs";
import { traceLightWorld } from "../dist/light-world.mjs";
const p = "dist/development/reflexos80/records.json",
  records = JSON.parse(fs.readFileSync(p)),
  audit = JSON.parse(fs.readFileSync("tests/reflexos80-independent-validation.json"));
const pattern = {
  1: "G",
  2: "B",
  3: "D",
  4: "I",
  5: "E",
  6: "J",
  7: "A",
  8: "B",
  9: "B",
  10: "C",
  11: "C",
  12: "H",
  13: "H",
  14: "J",
  15: "J",
  16: "I",
};
const kernels = {
  1: "aproximacao-final-reservada",
  2: "afastamento-inicial-util",
  3: "duas-janelas-complementares",
  4: "assimetria-de-compatibilidades",
  5: "revisao-de-acerto-local",
  6: "propagacao-entre-tres-cores",
  7: "desvio-contra-conflito-direto",
  8: "troca-de-lados",
  9: "salto-sem-trecho-fisico",
  10: "comparacao-da-utilidade-das-saidas",
  11: "consequencia-na-regiao-de-saida",
  12: "saida-e-retorno-util",
  13: "sequencia-de-regioes",
  14: "primeira-e-ultima-curvas-acopladas",
  15: "hipotese-com-contradicao",
  16: "alteracao-causal-comparada",
};
const intro = {
  1: "primeira-reflexao",
  2: "virada-obliqua",
  3: "retorno-sem-sobreposicao",
  4: "encadeamento-curto",
  5: "contorno-de-parede",
  8: "escolha-de-receptor",
  9: "duas-fontes-independentes",
  10: "cadeia-contorna-parede",
  11: "reserva-da-chegada-azul",
  12: "primeiro-salto-universal",
  18: "duas-incidencias-um-angulo",
};
const tierReason = {
  basic:
    "Básico: a relação é apresentada em um percurso curto ou num conflito local entre duas cores; nenhuma classificação usa precisão angular.",
  apprentice:
    "Aprendiz: compara uma alternativa já ensinada com uma restrição nova ou recombina duas relações locais; as fases de uma cor consolidam o repertório sem introduzir precisão.",
  intermediate:
    "Intermediário: a escolha de uma chegada, saída ou região precisa ser confrontada com outra decisão relacionada; alterna encadeamentos de duas ou três relações com consolidação de uma cor.",
  advanced:
    "Avançado: compara planos com consequência em outra chegada ou região; a justificativa é a dependência documentada, não o número de objetos. As pausas de uma cor preservam variedade e não são alegadas como problemas globais.",
  master:
    "Mestre: revisita planos globais, hipóteses ou alterações que propagam pelas cores; intercala composições compactas e uma pausa de duas cores. A execução confortável é uma condição separada, nunca somada à profundidade lógica.",
  sage: "Modo Sábio: síntese do repertório anterior com descoberta própria, sustentada pelos trajetos e contraprovas abaixo; não se afirma calibração com jogadores nem que cada fase seja universalmente mais difícil que a anterior.",
};
const state = (l, a) => ({
  ...l,
  objects: l.objects.map((o, i) => ({ ...o, angle: a[i] ?? o.angle })),
});
const route = (r) =>
  `${r.color}: ${r.reflections.map((h) => "E" + (h.objectIndex + 1)).join(" → ") || "sem reflexão"}${r.teleports.length ? " / portais " + r.teleports.map((t) => t.portalId).join(" → ") : ""} → ${r.status === "target" ? "alvo" : r.status}`;
const rows = [];
for (const rec of records) {
  const l = rec.level,
    e = rec.editorial,
    a = audit.levels.find((x) => x.id === l.id);
  if (!a) throw Error(l.id);
  const reference = traceLightWorld(state(l, l.solution));
  const w = a.witnesses[0];
  const shared = a.metrics.shared.length > 0;
  let fail;
  if (w) {
    const s = state(l, w.angles),
      routes = s.sources.map((src) => traceLightWorld({ ...s, sources: [src] }).rays[0]);
    fail = {
      caseId: w.caseId,
      angles: w.angles,
      individualRoutes: routes.map(route),
      jointStatus: w.jointStatus,
      collision: w.collisions[0],
      explanation: `A configuração completa leva ${routes.map((r) => r.color).join(", ")} aos respectivos alvos quando cada fonte é examinada sozinha, mas os rastros conjuntos entram em conflito em (${w.collisions[0].point.x.toFixed(1)}, ${w.collisions[0].point.y.toFixed(1)}). Mudar a ordem de disparo não libera esse espaço.`,
    };
  } else {
    const c = rec.cases.find(
      (c) =>
        !c.sourceIndices &&
        !["initial", "solution"].includes(c.id) &&
        !c.id.includes("probe") &&
        c.expectedStatus !== "target",
    ) ??
      rec.cases.find((c) => c.id === "initial") ?? {
        id: "initial",
        angles: l.objects.map((o) => o.angle),
      };
    const world = traceLightWorld(state(l, c.angles));
    fail = {
      caseId: c.id,
      angles: c.angles,
      status: world.status,
      routes: world.rays.map(route),
      explanation: `A alternativa registrada ${c.id} não completa a chegada: ${world.rays.map(route).join("; ")}. O contraste permite conferir a direção ou a conexão escolhida, sem proibir outras soluções válidas.`,
    };
  }
  let kernel =
    intro[l.number] ??
    (shared
      ? l.number === 29
        ? "atalhos-conflicting-versus-espelho-comum"
        : l.number === 40
          ? "orientacao-comum-e-terceira-cor"
          : l.number === 52
            ? "portal-antes-do-recurso-comum"
            : l.number === 64
              ? "orientacao-comum-compacta-e-rosa"
              : "orientacao-comum-inverte-continuacao-rosa"
      : kernels[e.primaryConcept]);
  const primary = shared ? "F" : pattern[e.primaryConcept],
    others = [
      ...new Set([
        ...(w ? ["A", "E"] : []),
        ...e.complementaryConcepts.map((c) => pattern[c]),
        ...(shared ? ["F"] : []),
      ]),
    ].filter((x) => x !== primary);
  const dependencies =
    (l.number <= 9
      ? e.dependencies
      : `Escopo: relações entre as alternativas documentadas, não necessidade em todo o espaço contínuo. ${e.dependencies}`) +
    (w
      ? ` Referência conjunta: ${reference.rays.map(route).join("; ")}. O contraste com ${w.caseId} demonstra a incompatibilidade que precisa ser evitada, não exclusividade desta referência.`
      : "");
  const discovery =
    l.number === 16
      ? "O filtro superior não aceita dourado: compare o que permanece viável para cada cor e adapte a última curva à chegada escolhida. A diferença em relação ao mapa-base está arquivada; esse mapa-base não é a fase 15."
      : e.centralDeduction;
  const row = {
    number: l.number,
    id: l.id,
    band: e.band,
    primaryPattern: primary,
    combinedPatterns: others,
    decisionKernel: kernel,
    discovery,
    plausibleFailure: fail,
    dependencies,
    difficultyRationale: `${tierReason[l.campaignBand]} Relação central: ${discovery}`,
    referenceRoutes: reference.rays.map(route),
    concept: e.primaryConcept,
    combinedConcepts: e.complementaryConcepts,
    comfortSeparate: true,
    limits:
      "Testes de configurações e catálogos finitos; não provam unicidade, mínimo de recursos, necessidade universal ou dificuldade humana.",
  };
  Object.assign(e, {
    primaryPattern: primary,
    combinedPatterns: others,
    decisionKernel: kernel,
    centralDeduction: discovery,
    plausibleFailure: fail,
    dependencies,
    difficultyRationale: row.difficultyRationale,
  });
  rows.push(row);
}
const repeated = [];
for (let i = 2; i < rows.length; i++)
  if (
    rows[i].decisionKernel === rows[i - 1].decisionKernel &&
    rows[i].decisionKernel === rows[i - 2].decisionKernel
  )
    repeated.push(rows[i].number);
if (repeated.length) throw Error("Repeated kernels " + repeated);
fs.writeFileSync(p, JSON.stringify(records, null, 2));
fs.writeFileSync(
  "docs/reflexos80/editorial-final.json",
  JSON.stringify(
    {
      count: 80,
      patterns: [...new Set(rows.flatMap((r) => [r.primaryPattern, ...r.combinedPatterns]))].sort(),
      consecutiveTripleKernels: repeated,
      records: rows,
    },
    null,
    2,
  ),
);
console.log(
  JSON.stringify({
    count: rows.length,
    repeated,
    patterns: [...new Set(rows.flatMap((r) => [r.primaryPattern, ...r.combinedPatterns]))].sort(),
  }),
);
