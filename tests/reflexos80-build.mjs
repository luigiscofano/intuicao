import fs from "node:fs";
import zlib from "node:zlib";
import { traceLightWorld } from "../dist/light-world.mjs";
import { referenceState, cataloguedConfigurations } from "./light-v5-incidence-tests.mjs";
const old = JSON.parse(
  zlib.gunzipSync(fs.readFileSync("dist/development/reflexos-v5/evidence-records.json.gz")),
);
const groups = JSON.parse(fs.readFileSync("docs/reflexos80/editorial-proposed-roster.json"));
const bands = ["basic", "apprentice", "intermediate", "advanced", "master", "sage"],
  labels = ["Básico", "Aprendiz", "Intermediário", "Avançado", "Mestre", "Modo Sábio"];
fs.mkdirSync("dist/development/reflexos80", { recursive: true });
fs.writeFileSync(
  "dist/development/reflexos80/previous-500.json",
  JSON.stringify(old.map((r) => r.level)),
);
const records = [];
let number = 0;
for (let b = 0; b < groups.length; b++)
  for (const originNumber of groups[b]) {
    number++;
    let source,
      recomposed = false;
    if (originNumber === 0) {
      recomposed = true;
      source = {
        level: {
          id: "light-v6-intro-chain",
          name: "Duas curvas, um caminho",
          width: 800,
          height: 460,
          sources: [{ x: 90, y: 340, angle: 0, color: "gold" }],
          targets: [{ x: 390, y: 120, radius: 22, color: "gold" }],
          objects: [
            { type: "mirror", x: 280, y: 340, length: 124.8, angle: -70 },
            { type: "mirror", x: 280, y: 120, length: 124.8, angle: 15 },
          ],
          portals: [],
          solution: [-45, -45],
          sourceAngle: 0,
          requiredBounces: 2,
          wallPurpose: [],
          decoyCount: 0,
          tutorial: "Compare a direção que chega a cada espelho com a direção que precisa sair.",
          hint: "Planeje as duas curvas. Uma rota alternativa válida também é aceita.",
          rules: "Leve a luz ao alvo.",
        },
        editorial: {
          primaryConcept: 1,
          complementaryConcepts: [],
          centralDeduction:
            "Encadear duas reflexões confortáveis: a primeira leva à região superior e a segunda à chegada. A solução direta alternativa é legítima; não se afirma necessidade dos dois espelhos.",
          dependencies:
            "A referência alinha a saída do primeiro espelho com o segundo; a última curva entrega ao alvo.",
          difficultyRationale:
            "Consolidação de uma fonte antes de estrear paredes; não é um desafio de precisão.",
          distinction: "Encadeamento curto sem nova mecânica.",
        },
        cases: [
          {
            id: "solution",
            angles: [-45, -45],
            expectedStatus: "target",
            claim: "Referência de duas curvas; não exclusiva.",
          },
          {
            id: "direct-alternative",
            angles: [(Math.atan2(-220, 110) * 90) / Math.PI, -45],
            expectedStatus: "target",
            claim: "Alternativa direta aceita; o segundo espelho não é exigido.",
          },
        ],
      };
      source.level.target = { ...source.level.targets[0] };
    } else {
      source = structuredClone(old[originNumber - 1]);
      const custom = "tests/reflexos80-recomposed-" + originNumber + ".json";
      if (fs.existsSync(custom)) {
        source.level = JSON.parse(fs.readFileSync(custom)).level;
        recomposed = true;
      }
    }
    const previousId = originNumber ? old[originNumber - 1].level.id : null;
    const level = source.level;
    if (recomposed && originNumber) level.id = "light-v6-recomposed-" + originNumber;
    level.number = number;
    level.campaignNumber = number;
    level.campaignBand = bands[b];
    level.campaignRevision = "reflexos80-v6";
    delete level.stage;
    delete level.stageName;
    const cases = (source.cases ?? []).map((c) => {
      const s = referenceState(level, c.angles);
      if (c.sourceIndices) s.sources = c.sourceIndices.map((i) => s.sources[i]);
      const status = traceLightWorld(s).status;
      return {
        id: c.id,
        angles: c.angles,
        ...(c.sourceIndices ? { sourceIndices: c.sourceIndices } : {}),
        expectedStatus: status,
        claim: recomposed
          ? "Configuração histórica reexecutada na composição atual; resultado atual registrado, sem herdar conclusões universais."
          : c.claim,
      };
    });
    if (!cases.some((c) => c.id === "solution"))
      cases.unshift({
        id: "solution",
        angles: level.solution,
        expectedStatus: "target",
        claim: "Referência conjunta, não exclusiva.",
      });
    const configurations = [];
    if (originNumber) {
      for (const c of cataloguedConfigurations(old[originNumber - 1])) {
        const s = referenceState(level, c.angles);
        if (c.sourceIndices) s.sources = c.sourceIndices.map((i) => s.sources[i]);
        configurations.push({
          angles: c.angles,
          ...(c.sourceIndices ? { sourceIndices: c.sourceIndices } : {}),
          expectedStatus: traceLightWorld(s).status,
          origin: c.origin,
        });
      }
    }
    const unique = [
      ...new Map(
        configurations.map((c) => [JSON.stringify([c.angles, c.sourceIndices]), c]),
      ).values(),
    ];
    const e = source.editorial;
    const record = {
      level,
      origin: {
        previousNumber: originNumber || null,
        previousId,
        recomposed,
        action: recomposed ? "new-version-new-identity" : "retained-geometry-and-identity",
        archive: "../reflexos-v5/evidence-records.json.gz",
        transformation:
          originNumber === 0
            ? "Nova introdução em dados; dimensões históricas inalteradas."
            : [261, 398].includes(originNumber)
              ? "Centros de fontes, alvos, objetos e portais recombinados por homotetia0.8 ao redor400,230; comprimentos, raios, ângulos e física inalterados."
              : recomposed
                ? "Alvo rosa deslocado80px para trás na mesma chegada final (370,195→370,115); demais objetos e dimensões preservados."
                : "Somente ordem/faixa e metadados editoriais.",
      },
      editorial: {
        primaryConcept: e.primaryConcept,
        complementaryConcepts: e.complementaryConcepts,
        centralDeduction: e.centralDeduction,
        dependencies: e.dependencies,
        difficultyRationale: e.difficultyRationale,
        distinction: e.distinction,
        resources: {
          sources: level.sources.length,
          mirrors: level.objects.filter((o) => o.type === "mirror").length,
          walls: level.objects.filter((o) => o.type === "wall").length,
          portals: level.portals.length,
        },
        band: labels[b],
        review:
          "Curadoria documental e replay físico; não é teste com jogadores nem prova de unicidade ou necessidade universal.",
      },
      cases,
      validation: {
        finiteAngleCatalogue: unique,
        scope:
          "Catálogo finito reexecutado no mapa atual. Alterações preservam evidência antiga somente no arquivo histórico; não se transferem rascunhos ou conclusões.",
      },
    };
    records.push(record);
  }
fs.writeFileSync(
  "dist/light-levels.mjs",
  "// Reflexos80 v6: curated logical campaign; unchanged production physics and object dimensions.\nexport const lightLevels = " +
    JSON.stringify(
      records.map((r) => r.level),
      null,
      2,
    ) +
    ";\n",
);
fs.writeFileSync("dist/development/reflexos80/records.json", JSON.stringify(records, null, 2));
fs.writeFileSync(
  "dist/development/reflexos80/selection.json",
  JSON.stringify(
    records.map((r) => ({
      number: r.level.number,
      id: r.level.id,
      band: r.level.campaignBand,
      origin: r.origin,
    })),
    null,
    2,
  ),
);
console.log(
  JSON.stringify({
    levels: records.length,
    groups: groups.map((g) => g.length),
    recomposed: records.filter((r) => r.origin.recomposed).map((r) => r.level.number),
  }),
);
