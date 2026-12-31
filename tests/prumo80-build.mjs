import fs from "node:fs";
import crypto from "node:crypto";
import {
  geometryLocalAnalysis,
  validateGeometry,
  supportCells,
  neighbors,
  solveGeometry,
} from "../dist/geometry-games.mjs";
const raw = fs.readFileSync("dist/geometry-levels.mjs", "utf8"),
  legacy = JSON.parse(raw.split("export const GEOMETRY_LEVELS = ")[1].split(";\n")[0]).prumo;
const answerRaw = fs.readFileSync("dist/geometry-answers.mjs", "utf8");
const legacyAnswers = JSON.parse(
  answerRaw.split("export const GEOMETRY_ANSWERS=")[1].split(";\n")[0],
);
const compositions = JSON.parse(fs.readFileSync("tests/prumo80-build-compositions.json"));
const witnesses = fs.existsSync("tests/prumo80-build-editorial-witnesses.json")
  ? JSON.parse(fs.readFileSync("tests/prumo80-build-editorial-witnesses.json"))
  : {};
const independent = fs.existsSync("tests/prumo80-independent-validation.json")
  ? JSON.parse(fs.readFileSync("tests/prumo80-independent-validation.json"))
  : [];
const sortKeys = (v) =>
  Array.isArray(v)
    ? v.map(sortKeys)
    : v && typeof v === "object"
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((k) => [k, sortKeys(v[k])]),
        )
      : v;
const hash = (x) => crypto.createHash("sha256").update(JSON.stringify(x)).digest("hex");
const used = new Set(),
  newUsed = new Set();
const selections = [];
function select(r, c, p) {
  const pool = legacy.filter((l) => l.rows === r && l.cols === c && !used.has(l.id));
  const l = pool[Math.min(pool.length - 1, Math.floor(p * pool.length))];
  used.add(l.id);
  selections.push({ l: structuredClone(l), answer: legacyAnswers[l.id], old: true });
}
function fresh(n, i) {
  const pool = compositions.filter((l) => l.rows === n);
  const src = pool[i];
  if (newUsed.has(src.seed)) throw Error("dup");
  newUsed.add(src.seed);
  selections.push({
    l: { game: "prumo", rows: n, cols: n, supports: src.supports, seed: src.seed },
    answer: src.answer,
    old: false,
  });
}
function manual(a) {
  const n = 4;
  const supports = [...new Set(a)].map((id) => {
    const cs = a.flatMap((v, i) => (v === id ? [i] : []));
    return {
      id,
      x2: cs.reduce((s, c) => s + 2 * (c % n), 0) / cs.length,
      y2: cs.reduce((s, c) => s + 2 * Math.floor(c / n), 0) / cs.length,
    };
  });
  selections.push({ l: { game: "prumo", rows: n, cols: n, supports }, answer: a, old: false });
}
manual([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 2, 2, 2, 3]);
manual([0, 1, 1, 1, 0, 2, 2, 2, 0, 2, 2, 2, 3, 2, 2, 2]);
manual([0, 1, 1, 1, 0, 0, 0, 2, 3, 4, 0, 2, 5, 5, 5, 2]);
for (let i = 0; i < 12; i++) select(4, 4, 0.025 + i * 0.025);
for (let i = 0; i < 15; i++) {
  const dims = i === 4 || i === 10 ? [4, 4] : i % 3 === 2 ? [5, 5] : [4, 5];
  select(...dims, 0.1 + i * 0.035);
}
for (let i = 0; i < 15; i++)
  select(
    ...[
      [5, 5],
      [5, 6],
      [6, 6],
    ][i % 3],
    0.1 + i * 0.035,
  );
let k7 = 0,
  k8 = 0,
  k9 = 0,
  k10 = 0;
for (const d of [6, 7, 56, 7, 7, 6, 8, 7, 5, 8, 7, 8, 6, 8, 7]) {
  if (d >= 7 && d < 20) fresh(d, d === 7 ? k7++ : k8++);
  else select(d === 56 ? 5 : d, d === 56 ? 6 : d, 0.7);
}
for (const d of [8, 6, 9, 8, 56, 9, 8, 10, 6, 9, 8, 10, 5, 9, 10]) {
  if (d >= 7 && d < 20) fresh(d, d === 8 ? k8++ : d === 9 ? k9++ : k10++);
  else select(d === 56 ? 5 : d, d === 56 ? 6 : d, 0.85);
}
select(6, 6, 0.95);
fresh(8, k8++);
fresh(9, k9++);
fresh(10, k10++);
select(6, 6, 0.99);
const tiers = ["Básico", "Aprendiz", "Intermediário", "Avançado", "Mestre", "Modo Sábio"];
const goals = [
  "apoio e incidência",
  "borda e canto",
  "conectividade",
  "distância e momentos",
  "compensação em dois eixos",
  "cobertura conjunta",
];
const asym = (cs, l, p) =>
  !cs.every((c) => {
    const x = p.x2 - (c % l.cols),
      y = p.y2 - Math.floor(c / l.cols);
    return (
      Number.isInteger(x) &&
      Number.isInteger(y) &&
      x >= 0 &&
      y >= 0 &&
      x < l.cols &&
      y < l.rows &&
      cs.includes(y * l.cols + x)
    );
  });
function canonical(a, r, c) {
  const variants = [];
  for (let t = 0; t < 8; t++) {
    let rr = t % 2 ? c : r,
      cc = t % 2 ? r : c,
      out = Array(a.length);
    for (let y = 0; y < r; y++)
      for (let x = 0; x < c; x++) {
        let xx = x,
          yy = y;
        if (t & 1) [xx, yy] = [yy, xx];
        if (t & 2) xx = cc - 1 - xx;
        if (t & 4) yy = rr - 1 - yy;
        out[yy * cc + xx] = a[y * c + x];
      }
    const map = new Map();
    out = out.map((v) => {
      if (!map.has(v)) map.set(v, map.size);
      return map.get(v);
    });
    variants.push(rr + "x" + cc + ":" + out.join(","));
  }
  return variants.sort()[0];
}
const campaign = [],
  answers = {},
  audit = [];
for (let ix = 0; ix < selections.length; ix++) {
  const { l, answer: a, old } = selections[ix],
    num = ix + 1,
    stage = Math.min(6, 1 + Math.floor(ix / 15)),
    position = (ix % 15) + 1;
  if (!validateGeometry(l, a).complete) throw Error("invalid " + num);
  const local = geometryLocalAnalysis(l, {}),
    pieces = l.supports.map((p, s) => {
      const cs = a.flatMap((v, c) => (v === s ? [c] : [])),
        xs = cs.map((c) => c % l.cols),
        ys = cs.map((c) => Math.floor(c / l.cols)),
        box = (Math.max(...xs) - Math.min(...xs) + 1) * (Math.max(...ys) - Math.min(...ys) + 1),
        art = [];
      for (const c of cs) {
        const remain = new Set(cs.filter((v) => v !== c));
        if (remain.size < 2) continue;
        const q = [...remain].slice(0, 1),
          seen = new Set(q);
        for (const v of q)
          for (const w of neighbors(v, l.rows, l.cols))
            if (remain.has(w) && !seen.has(w)) {
              seen.add(w);
              q.push(w);
            }
        if (seen.size !== remain.size) art.push(c);
      }
      return {
        support: s,
        cells: cs,
        incidentCells: supportCells(l, p),
        size: cs.length,
        nonRectangular: box !== cs.length,
        asymmetric: asym(cs, l, p),
        articulationCells: art,
        momentX: cs.reduce((sum, c) => sum + 2 * (c % l.cols) - p.x2, 0),
        momentY: cs.reduce((sum, c) => sum + 2 * Math.floor(c / l.cols) - p.y2, 0),
      };
    });
  const shared = local.candidates.flatMap((d, c) =>
    d.length > 1 ? [{ cell: c, supports: d, referenceOwner: a[c] }] : [],
  );
  const edgeMap = new Map();
  for (const x of shared)
    for (let j = 0; j < x.supports.length; j++)
      for (let k = j + 1; k < x.supports.length; k++) {
        const pair = [x.supports[j], x.supports[k]],
          key = pair.join("-");
        if (!edgeMap.has(key)) edgeMap.set(key, { supports: pair, cells: [] });
        edgeMap.get(key).cells.push(x.cell);
      }
  const dependencies = [...edgeMap.values()].sort((a, b) => b.cells.length - a.cells.length);
  let core = [
    "border-support",
    "support-incidence",
    "connectivity-path",
    "moment-bounds",
    "global-coverage",
  ][ix % 5];
  if (stage === 1)
    core =
      ix < 3
        ? "support-incidence"
        : ix === 5
          ? "connectivity-path"
          : ix === 6
            ? "moment-bounds"
            : ix % 2
              ? "border-support"
              : "support-incidence";
  if (num >= 76)
    core = [
      "asymmetric-compensation",
      "shared-corridor",
      "compensation-and-access",
      "dependency-chain",
      "global-coverage",
    ][num - 76];
  if (
    num < 76 &&
    core !== "support-incidence" &&
    !local.eliminations.some((e) => e.technique === core)
  )
    core = local.eliminations.some((e) => e.technique === "moment-bounds")
      ? "moment-bounds"
      : local.eliminations.some((e) => e.technique === "connectivity-path")
        ? "connectivity-path"
        : local.eliminations.some((e) => e.technique === "border-support")
          ? "border-support"
          : "support-incidence";
  const evidence = (core === "support-incidence" ? local.forced : local.eliminations)
    .filter((e) => e.technique === core)
    .slice(0, 3);
  const trace = [
    ...local.forced.filter((e) => e.technique === "support-incidence").slice(0, 2),
    ...evidence,
    ...local.eliminations.filter((e) => e.technique === "moment-bounds").slice(0, 2),
    ...local.eliminations.filter((e) => e.technique === "connectivity-path").slice(0, 2),
  ];
  const asymPiece = pieces.find((p) => p.asymmetric),
    corridor = pieces.find((p) => p.articulationCells.length && p.nonRectangular);
  const label = (c) => `L${Math.floor(c / l.cols) + 1}C${(c % l.cols) + 1}`;
  let idea =
    evidence[0]?.explanation ||
    local.eliminations.find((e) => e.technique === "moment-bounds")?.explanation ||
    local.forced[0]?.explanation;
  if (core === "asymmetric-compensation" && asymPiece)
    idea = `A peça ${asymPiece.support + 1} tem ${asymPiece.size} casas e forma assimétrica: os momentos inteiros em x e y somam zero, sem exigir espelhamento.`;
  if (core === "shared-corridor" && corridor)
    idea = `Na partição certificada, ${label(corridor.articulationCells[0])} liga trechos da peça ${corridor.support + 1}; as candidatas locais de cobertura devem ser resolvidas em conjunto, não como regiões independentes.`;
  if (core === "dependency-chain")
    idea = `As disputas locais por casas conectam ${new Set(dependencies.flatMap((d) => d.supports)).size} apoios; uma atribuição retira a mesma casa das compensações e rotas dos vizinhos. O grafo registra candidatas, não uma prova de unicidade.`;
  if (core === "global-coverage")
    idea = `Equilibrar uma peça não basta: todas as ${l.rows * l.cols} casas precisam ser cobertas uma vez. ${shared.length} casas ainda têm apoios concorrentes após a propagação local; confronte os momentos com a conexão e a cobertura conjunta.`;
  let teachingWitness = null;
  if (num === 15) {
    core = "global-coverage";
    teachingWitness = {
      kind: "joint-partition",
      cells: a.length,
      sharedCandidateCells: shared,
      referencePieceCount: pieces.length,
      scope:
        "A cobertura completa deve usar cada casa uma vez; candidatas locais concorrentes não são soluções completas.",
    };
    idea = `Feche a partição conjunta: os ${pieces.length} apoios precisam cobrir as ${a.length} casas uma única vez. Após incidência, borda e compensação, ${shared.length} casas ainda têm apoios concorrentes; reservar uma para uma peça a retira das outras.`;
  }
  if (num === 16 && asymPiece) {
    const p = l.supports[asymPiece.support];
    teachingWitness = {
      kind: "asymmetric-distance-compensation",
      support: asymPiece.support,
      cells: asymPiece.cells,
      contributions: asymPiece.cells.map((c) => ({
        cell: c,
        x: 2 * (c % l.cols) - p.x2,
        y: 2 * Math.floor(c / l.cols) - p.y2,
      })),
      momentX: 0,
      momentY: 0,
      coordinateScale: 2,
      scope:
        "Forma conectada certificada; o equilíbrio não exige simetria nem igual quantidade de casas de cada lado.",
    };
    core = "asymmetric-compensation";
    idea =
      "Assimetria equilibrada no apoio A: três casas a uma coluna à esquerda compensam uma a uma coluna e outra a duas colunas à direita (−1−1−1+1+2=0). Acima e abaixo, as distâncias também se compensam. Conte massa × distância em cada eixo, não a quantidade de casas de cada lado.";
  }

  if (num === 6 && witnesses.basic6) {
    teachingWitness = witnesses.basic6;
    idea =
      "Equilíbrio não basta: as casas L2C2, L3C2, L1C1 e L4C3 têm momentos zero no apoio A, mas ficam desconectadas. Durante a edição isto é provisório; a resposta final deve unir a peça por lados.";
  }
  if (num === 7 && witnesses.basic7) {
    teachingWitness = witnesses.basic7;
    idea =
      "Conexão não basta: L2C2, L2C3 e L1C2 formam uma peça conectada ao apoio A, mas seus momentos são −1 e −2. Compense os dois eixos antes de concluir.";
  }
  if (num === 77 && witnesses.sage77) {
    teachingWitness = witnesses.sage77;
    idea = `Duas formas individualmente conectadas e equilibradas, dos apoios ${teachingWitness.supportA + 1} e ${teachingWitness.supportB + 1}, disputam ${label(teachingWitness.sharedCorridorCell)}: essa casa é uma articulação da segunda forma. As duas não podem coexistir na cobertura. O exemplo não afirma que a primeira forma admita uma partição completa.`;
  }
  if (num === 78 && witnesses.sage78?.combined) {
    teachingWitness = witnesses.sage78.combined;
    idea =
      "No estado parcial documentado, L5C8 não cabe no apoio 12: a compensação vertical possível está em [−50, −3]. A mesma casa não alcança o apoio 1. Combine acesso e momento, não apenas a quantidade de casas.";
  }
  if (num === 79 && witnesses.sage79?.chain) {
    teachingWitness = witnesses.sage79.chain;
    const chain = teachingWitness.witness;
    idea = `No estado parcial documentado, ${chain.steps.map((s) => `${label(s.dependsOnCell)} já obrigatória faz a compensação excluir o apoio ${s.excludedSupport + 1} de ${label(s.cell)}, que fica para o apoio ${s.forcedSupport + 1}`).join("; ")}. Cadeia entre os apoios ${chain.chain.map((s) => s + 1).join(" → ")}; a dependência foi conferida relaxando a casa anterior, sem afirmar uma única rota humana.`;
  }
  const id = old ? l.id : `prumo-v3-${String(num).padStart(3, "0")}`;
  let uniq = old
    ? { ...l.uniqueness, status: "legacy-certificate-pending-independent-review" }
    : {
        status: "inconclusive",
        count: null,
        exhaustive: false,
        method: "Partição certificada; pesquisa independente de alternativas pendente",
      };
  if (!old && l.rows === 4) {
    const s = solveGeometry(l, {}, 2);
    if (s.count !== 1 || !s.exhaustive) throw Error("manual not unique " + num);
    uniq = {
      status: "unique",
      count: 1,
      exhaustive: true,
      method: "enumeração de todos os subconjuntos conectados e equilibrados + cobertura",
    };
  }
  const review = independent.find((v) => v.id === id);
  const definitionSha256 = hash(sortKeys({ rows: l.rows, cols: l.cols, supports: l.supports }));
  if (review) {
    if (review.definitionSha256 !== definitionSha256) throw Error("stale independent " + id);
    if (review.uniqueness.status === "multiple") throw Error("known multiple " + id);
    uniq = {
      status: review.uniqueness.status,
      count: review.uniqueness.status === "unique" ? 1 : null,
      exhaustive: !old && l.rows === 4,
      exactRationalProof: !old && l.rows === 4,
      method: review.uniqueness.method,
      numerics: review.uniqueness.numerics,
      seconds: review.uniqueness.seconds,
      timeLimitSeconds: review.uniqueness.timeLimitSeconds,
      definitionSha256,
      certificate: "tests/prumo80-independent-validation.json#" + id,
      ...(old ? { historicalExactEnumeration: l.uniqueness } : {}),
    };
  }
  const origin = {
    mode: old ? "curated-unchanged" : "recomposed",
    sourceId: old ? l.id : null,
    sourceCampaignNumber: old ? +l.id.split("-").at(-1) : null,
    preservedStableId: old,
    changes: old ? [] : ["Nova partição integral; apoios derivados dos centros de massa exatos"],
    seed: l.seed ?? null,
  };
  const topo = {
    cells: a.length,
    pieces: pieces.length,
    largestPiece: Math.max(...pieces.map((p) => p.size)),
    smallestPiece: Math.min(...pieces.map((p) => p.size)),
    nonRectangularPieces: pieces.filter((p) => p.nonRectangular).length,
    asymmetricPieces: pieces.filter((p) => p.asymmetric).length,
  };
  const out = {
    ...l,
    id,
    version: old ? l.version : 3,
    regrasVersion: 1,
    campaignVersion: "prumo80-v1",
    campaignNumber: num,
    name: `${tiers[stage - 1]} ${String(position).padStart(2, "0")}`,
    stage,
    stageName: tiers[stage - 1],
    stagePosition: position,
    difficulty: tiers[stage - 1],
    lesson: idea,
    logicIdea: idea,
    deductionCore: core,
    origin,
    primaryFamily: core,
    templateKey: hash(canonical(a, l.rows, l.cols)),
    validation: {
      solutionVerified: true,
      method:
        "Momentos inteiros exatamente nulos nos dois eixos, incidência, conexão e cobertura integral",
      solutionHash: hash(a),
    },
    uniqueness: uniq,
    profile: {
      classification: "Curadoria editorial; não calibrada por jogadores",
      topology: topo,
      localDeduction: {
        solved: local.solved,
        forcedMoves: local.forced.length,
        eliminations: local.eliminations.length,
        rounds: local.rounds,
      },
      localTechniquesObserved: Object.entries(local.techniqueCounts).map(([id, count]) => ({
        id,
        count,
      })),
      interdependencies: {
        sharedCandidateCells: shared.length,
        pairs: dependencies.slice(0, 8),
        scope:
          "Conflitos de candidatas após propagação local, não prova de dependência humana obrigatória",
      },
    },
    reasoningTrace: {
      status: local.solved ? "local-complete" : "local-partial",
      summary: trace,
      scope: "Deduções locais verificáveis; não confundir com solução única",
    },
    designEvidence: {
      teachingWitness,
      pieces,
      sharedCandidateCells: shared.slice(0, 12),
      corridorWitness: corridor
        ? {
            support: corridor.support,
            cells: corridor.articulationCells,
            scope:
              "Articulações da solução certificada; não prova de obrigatoriedade em toda solução",
          }
        : null,
    },
  };
  campaign.push(out);
  answers[id] = a;
  audit.push({
    id,
    number: num,
    stage: tiers[stage - 1],
    dimensions: `${l.rows}×${l.cols}`,
    supports: l.supports,
    centralDeduction: core,
    explanation: idea,
    teachingWitness,
    interdependencies: out.profile.interdependencies,
    origin,
    validation: out.validation,
    uniqueness: uniq,
    templateKey: out.templateKey,
    topology: topo,
  });
  console.log(
    num,
    id,
    `${l.rows}x${l.cols}`,
    topo.pieces,
    topo.asymmetricPieces,
    local.eliminations.length,
    local.rounds,
  );
}
if (campaign.length !== 80) throw Error("count " + campaign.length);
for (let i = 2; i < 80; i++)
  if (
    campaign[i].templateKey === campaign[i - 1].templateKey &&
    campaign[i].templateKey === campaign[i - 2].templateKey
  )
    throw Error("template");
fs.writeFileSync(
  "dist/prumo-campaign.mjs",
  "// PRUMO80 curated/recomposed campaign; mathematical rules unchanged.\nexport const PRUMO_CAMPAIGN = " +
    JSON.stringify(campaign) +
    ";\n",
);
fs.writeFileSync(
  "dist/prumo-campaign-answers.mjs",
  "// Certified full partitions; not used as a solver oracle.\nexport const PRUMO_CAMPAIGN_ANSWERS = " +
    JSON.stringify(answers) +
    ";\n",
);
fs.writeFileSync("tests/prumo80-build-audit.json", JSON.stringify(audit, null, 2));
