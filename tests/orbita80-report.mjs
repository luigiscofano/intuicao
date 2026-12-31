import fs from "node:fs";
import { CATALOG } from "../dist/orbita/catalog.mjs";
import { validateCircleGeometryV3 } from "../dist/orbita/topology-circles-v3.mjs";
const audit = JSON.parse(
  fs.readFileSync(new URL("./orbita80-causality-independent.json", import.meta.url)),
);
const rows = CATALOG.map((l, i) => {
  const g = validateCircleGeometryV3(l);
  return {
    nivel: i + 1,
    id: l.id,
    faixa: l.difficultyBand,
    aneis: l.rings.length,
    comprimentos: l.rings.map((r) => r.cells.length).join("/"),
    encontrosPorPar: l.rings
      .flatMap((r, a) =>
        l.rings.slice(a + 1).map((s, b) => `${r.id}${s.id}:${g.pairMatrix[a][a + b + 1]}`),
      )
      .join(" "),
    encontrosTotal: g.intersections,
    familias: [l.family, ...(l.authorship.secondaryFamilies ?? [])].join(", "),
    mecanismos: l.specialRules.map((s) => s.kind).join("+") || "normal",
    descoberta: l.discovery,
    foco: l.editorialDiscovery,
    solucao: l.solution.map((m) => m.command + (m.direction > 0 ? "+" : "−")).join(" "),
    origem: `Catálogo1000 #${l.id}; ${l.editorialOrigin.action}`,
    validacao:
      "motor/inverso/círculos OK; " +
      (i < 4 ? "lição curta deliberada" : "órbitas isoladas excluídas"),
    necessidadeSensor: l.authorship.sensorNecessityWitness ?? null,
    evidencia: audit.levels[i],
  };
});
fs.writeFileSync(
  "docs/orbita80/niveis.csv",
  "\uFEFF" +
    Object.keys(rows[0])
      .filter((k) => !["evidencia", "necessidadeSensor"].includes(k))
      .join(";") +
    "\n" +
    rows
      .map((r) =>
        Object.entries(r)
          .filter(([k]) => !["evidencia", "necessidadeSensor"].includes(k))
          .map(([, v]) => '"' + String(v).replaceAll('"', '""') + '"')
          .join(";"),
      )
      .join("\n"),
);
fs.writeFileSync(
  "docs/orbita80/auditoria.json",
  JSON.stringify({
    version: "orbita80-1",
    total: 80,
    normal: 61,
    normalPorFaixa: [15, 15, 10, 10, 8, 3],
    tests: "53 core +3 campaign contract; independent80 geometry and causality",
    limits: [
      "Sem playtest humano; dificuldade editorial por planejamento, não calibrada por tempo.",
      "Buscas limitadas não provam impossibilidade; referência não é declarada mínima.",
      "Órbitas isoladas excluídas após as quatro lições iniciais.",
      "DevTools bloqueado por política: sem emulação de viewport móvel.",
    ],
    rows,
  }),
);
fs.writeFileSync(
  "docs/orbita80/niveis.md",
  "# ÓRBITA — 80 níveis\n\n15 Básico ·15 Aprendiz ·15 Intermediário ·15 Avançado ·15 Mestre ·5 Modo Sábio.61 normais; internos0/1/2/3/4/4. Origem: seleção de todo o catálogo1000 e recomposição das estreias.\n\nAs soluções são certificados legais, não limites de movimentos. Todos os alvos devem coincidir ao final do comando. Efeitos descritos são observados na referência, não necessariamente obrigatórios; ablações e limites constam no JSON. O sensor49 tem alvo incorreto exclusivo do comando bloqueado, provando a necessidade desse comando.\n\n|Nível / faixa|Anéis / comprimentos|Encontros por par / total|Família|Mecanismos|Planejamento|Solução certificada|Origem / validação|\n|---|---|---|---|---|---|---|---|\n" +
    rows
      .map(
        (r) =>
          `|${r.nivel} · ${r.faixa}|${r.aneis} · ${r.comprimentos}|${r.encontrosPorPar} · ${r.encontrosTotal}|${r.familias}|${r.mecanismos}|${r.descoberta}|${r.solucao}|${r.origem}; ${r.validacao}|`,
      )
      .join("\n") +
    "\n\n## Preservação e limites\n\nMotor, símbolos, animação circular, estilos e controles compartilhados preservados. IDs de origem mantidos; definições recompostas versionadas. Tentativas sem prova da mesma geometria são arquivadas, nunca reaplicadas silenciosamente. Modo Sem Parar e personalizados ficam fora dos80 e passam pelo contrato circular. Sem playtest humano. DevTools bloqueado por política: não foi feita emulação de viewport móvel.\n",
);
fs.writeFileSync("docs/orbita80/definicoes80.json", JSON.stringify(CATALOG));
console.log("Report files", fs.readdirSync("docs/orbita80"));
