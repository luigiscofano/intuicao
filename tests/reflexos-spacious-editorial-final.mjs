import fs from "node:fs";
import { traceLightWorld } from "../dist/light-world.mjs";
import { applyAngles } from "./reflexos80-independent.mjs";
const path = "dist/development/reflexos-spacious/records.json",
  records = JSON.parse(fs.readFileSync(path)),
  baseline = JSON.parse(fs.readFileSync("dist/development/reflexos80/records.json")),
  physics = JSON.parse(fs.readFileSync("tests/reflexos-spacious-physics.json"));
const topology = (w) =>
  JSON.stringify(
    w.rays.map((r) => [
      r.color,
      r.reflections.map((h) => h.objectIndex),
      r.teleports.map((t) => t.portalId),
    ]),
  );
const route = (r) =>
  `${r.color}: ${r.reflections.map((h) => "E" + (h.objectIndex + 1)).join(" → ") || "sem reflexão"}${r.teleports.length ? " / portais " + r.teleports.map((t) => t.portalId).join(" → ") : ""} → ${r.status === "target" ? "alvo" : r.status}`;
const revised = {
  19: "Compare a saída dourada por g2a com a alternativa por g1a: a proximidade da entrada não determina a compatibilidade da chegada com o azul.",
  24: "Uma escolha dourada pelo portal evita a região inicial, mas pode colidir com azul na região da saída. Compare a continuação após o salto, não apenas o acesso à entrada.",
  31: "Compare a chegada azul por E5 com a última curva alternativa: ambas podem acertar isoladamente, mas a compatibilidade com dourado depende da aproximação completa. A referência revisa os dois trajetos; não se afirma exclusividade contínua.",
  33: "Compare as aproximações alternativas ao alvo azul e o espaço que cada uma ocupa diante da outra cor. Esta composição deriva de um par documental com mudança de alvo; o contraste histórico controlado está arquivado, enquanto as paredes e posições atuais são avaliadas por suas próprias contraprovas.",
  35: "A rota direta rosa ocupa uma região incompatível com outra cor. Na referência, afastar-se inicialmente do alvo prepara outra aproximação e permite compatibilizar também a chegada dourada. As alternativas catalogadas não demonstram necessidade em todo o contínuo.",
  36: "A aproximação azul aparentemente equivalente não conserva as compatibilidades da outra chegada. Reavalie o percurso completo em vez de copiar a distribuição visual. O par histórico mudou o alvo; a revisão atual contém sua própria parede e não é apresentada como um experimento em que apenas uma coordenada difere.",
  42: "No catálogo documentado, uma escolha dourada condiciona a alternativa rosa; essa escolha rosa, por sua vez, condiciona a azul. As três decisões não são independentes.",
  48: "A escolha azul pelo portal pode levar a um conflito na região da saída, distante do acesso. A consequência remota decide se o percurso localmente correto cabe no conjunto.",
  49: "A escolha dourada condiciona uma alternativa rosa; a rosa remanescente determina a alternativa azul compatível. A cadeia é conferida no domínio finito documentado.",
  53: "A dourada deixa sua região de origem, visita uma região intermediária e retorna por outra aproximação ao alvo. Compare esse retorno útil com as chegadas diretas incompatíveis.",
  60: "Compare planos que usam aproximações diferentes ao alvo rosa: a mudança da chegada altera quais rotas das outras cores continuam compatíveis. O contraste controlado de origem está arquivado; a revisão espacial atual é sustentada pelos próprios percursos reproduzidos.",
  65: "A saída dourada por g2a permite um acordo que a alternativa por g1a não conserva. Compare a região ocupada depois do salto; escolher pela proximidade da entrada pode manter o conflito.",
  71: "A entrada gold1a não aceita a alternativa dourada considerada no mapa-base histórico. As opções remanescentes propagam restrições pelas outras cores; a validade decorre das cores aceitas e dos trajetos atuais, não de uma exigência oculta de usar o filtro.",
  73: "Suponha a alternativa rosa direta: ela elimina uma opção dourada e uma azul; a dourada restante elimina a última azul. A contradição envolve três relações do catálogo documentado.",
  76: "A hipótese rosa condiciona dourado; dourado condiciona azul; a continuação azul contradiz a hipótese rosa inicial. Resolva a dependência global no mapa aberto, sem usar paredes como atalho lógico.",
  77: "O filtro de gold1a impede a alternativa dourada dessa entrada. Mesmo com essa opção retirada, as três cores mantêm escolhas locais cuja compatibilidade exige examinar a hipótese triangular documentada.",
};
const proof = {
  caseStatuses: 0,
  individualTargetPaths: 0,
  fullTargetPaths: 0,
  errors: [],
  levels: [],
};
for (let i = 0; i < records.length; i++) {
  const rec = records[i],
    old = baseline[i],
    l = rec.level,
    e = rec.editorial,
    p = physics.levels.find((x) => x.id === l.id);
  if (!p) throw Error("Missing physics " + l.id);
  const per = { number: i + 1, caseStatuses: 0, targetPaths: 0, errors: [] };
  for (const ca of old.cases) {
    const before = applyAngles(old.level, ca.angles),
      after = applyAngles(l, ca.angles);
    if (ca.sourceIndices) {
      before.sources = ca.sourceIndices.map((i) => before.sources[i]);
      after.sources = ca.sourceIndices.map((i) => after.sources[i]);
    }
    const a = traceLightWorld(before),
      b = traceLightWorld(after);
    proof.caseStatuses++;
    per.caseStatuses++;
    if (a.status !== b.status) per.errors.push([ca.id, "status", a.status, b.status]);
    if (a.status === "target") {
      proof.fullTargetPaths++;
      if (topology(a) !== topology(b)) per.errors.push([ca.id, "winning-full-itinerary"]);
    }
    for (let si = 0; si < old.level.sources.length; si++) {
      const a = traceLightWorld({
          ...applyAngles(old.level, ca.angles),
          sources: [old.level.sources[si]],
        }),
        b = traceLightWorld({ ...applyAngles(l, ca.angles), sources: [l.sources[si]] });
      if (a.status === "target") {
        proof.individualTargetPaths++;
        per.targetPaths++;
        if (b.status !== "target" || topology(a) !== topology(b))
          per.errors.push([ca.id, "winning-individual-itinerary", si, a.status, b.status]);
      }
    }
  }
  proof.errors.push(...per.errors.map((x) => [i + 1, ...x]));
  proof.levels.push(per);
  const solution = traceLightWorld(applyAngles(l)),
    w = p.witnesses[0];
  e.resources = {
    sources: l.sources.length,
    mirrors: l.objects.filter((o) => o.type === "mirror").length,
    walls: l.objects.filter((o) => o.type === "wall").length,
    portals: l.portals.length,
  };
  if (revised[i + 1]) {
    e.centralDeduction = revised[i + 1];
    e.distinction = "Distinção lógica atual: " + revised[i + 1];
  }
  if (i + 1 === 16)
    e.distinction =
      "O filtro diferencia os acessos atuais. A comparação controlada com o mapa-base pertence ao registro histórico, não a uma afirmação de que somente um objeto difere entre mapas atuais.";
  if (w) {
    const s = applyAngles(l, w.angles),
      individual = s.sources.map((src) => traceLightWorld({ ...s, sources: [src] }).rays[0]);
    e.plausibleFailure = {
      caseId: w.caseId,
      angles: w.angles,
      individualRoutes: individual.map(route),
      jointStatus: w.jointStatus,
      collision: w.collisions[0],
      explanation: `Na configuração completa, cada cor chega isoladamente, mas o conjunto apresenta ${w.jointStatus} entre ${w.collisions[0].colors.join(" e ")} em (${w.collisions[0].point.x.toFixed(1)}, ${w.collisions[0].point.y.toFixed(1)}). Os rastros persistentes tornam a ordem de disparo insuficiente para liberar a região.`,
    };
  } else {
    const ca = rec.cases.find(
      (c) =>
        !c.sourceIndices &&
        !["solution", "initial"].includes(c.id) &&
        c.expectedStatus !== "target",
    ) ?? {
      id: "initial",
      angles: l.objects.filter((o) => o.type === "mirror").map((o) => o.angle),
    };
    const world = traceLightWorld(applyAngles(l, ca.angles));
    e.plausibleFailure = {
      caseId: ca.id,
      angles: ca.angles,
      status: world.status,
      routes: world.rays.map(route),
      explanation: `A alternativa registrada não completa o conjunto: ${world.rays.map(route).join("; ")}. Outras soluções válidas continuam aceitas.`,
    };
  }
  e.dependencies = `Relação central nas alternativas documentadas: ${e.centralDeduction} Referência conjunta atual: ${solution.rays.map(route).join("; ")}. ${w ? "O contraste com " + w.caseId + " demonstra a incompatibilidade espacial que precisa ser evitada, sem provar exclusividade da referência." : "A comparação verifica uma conexão local; não se inventa dependência entre cores ausentes."}`;
  const head = e.difficultyRationale.split(/ Relação central(?: atual)?:/)[0];
  e.difficultyRationale = head + " Relação central atual: " + e.centralDeduction;
  if (rec.wallPurposeCertificate) {
    const c = rec.wallPurposeCertificate;
    e.wallPurpose = {
      wall: c.wall,
      ablation: c.ablation,
      purpose:
        "A parede absorvente fecha um percurso adicional que atingia o alvo na ablação sem parede. As escolhas narrativas principais, seus resultados e seus itinerários vencedores permanecem; assim a parede delimita uma região útil sem substituir a dedução entre cores por uma proibição escondida.",
      scope:
        "Necessidade universal da parede e eliminação de todos os atalhos não demonstradas; outras soluções físicas permanecem aceitas.",
    };
  }
  e.spatialEditorialReview = {
    namedCaseStatusPreservation: per.caseStatuses,
    winningIndividualItinerariesPreserved: per.targetPaths,
    errors: per.errors,
    scope:
      "Comparação física entre os 80 mapas v6 arquivados e as composições atuais. Somente o catálogo nomeado; não prova equivalência de todo o espaço contínuo.",
  };
}
if (proof.errors.length) {
  console.log(JSON.stringify(proof.errors));
  throw Error("Editorial preservation failed");
}
fs.writeFileSync(path, JSON.stringify(records, null, 2));
fs.writeFileSync("tests/reflexos-spacious-editorial-proof.json", JSON.stringify(proof, null, 2));
const concepts = [
    ...new Set(
      records.flatMap((r) => [r.editorial.primaryConcept, ...r.editorial.complementaryConcepts]),
    ),
  ].sort((a, b) => a - b),
  patterns = [
    ...new Set(
      records.flatMap((r) => [r.editorial.primaryPattern, ...r.editorial.combinedPatterns]),
    ),
  ].sort(),
  kernels = records.map((r) => r.editorial.decisionKernel);
if (kernels.some((k, i) => i > 1 && k === kernels[i - 1] && k === kernels[i - 2]))
  throw Error("triplekernel");
const wallRows = records
  .filter((r) => r.wallPurposeCertificate)
  .map((r) => {
    const c = r.wallPurposeCertificate;
    return `| ${r.level.number} | ${c.ablation.color} | ${c.ablation.alternativeMirrorRoute.map((i) => "E" + (i + 1)).join(" → ")} | alvo sem parede → parede com barreira |`;
  })
  .join("\n");
fs.writeFileSync(
  "docs/reflexos-spacious/editorial-and-walls.md",
  `# Reflexos — espaço e paredes com função\n\n## Resultado editorial\n\nA revisão mantém 80 níveis, os 16 conceitos e todos os padrões A–J, sem três núcleos de decisão iguais consecutivos. Há 33 mapas com paredes; 64 níveis conservam contraprova completa de conflito, dos quais 41 continuam inteiramente sem paredes. O Sábio 76 permanece aberto. O motor, os controles e as dimensões dos objetos não foram usados para encobrir desconforto.\n\nOs recursos das fichas foram recalculados sobre os objetos atuais. As alternativas plausíveis, percursos e coordenadas de colisão foram reconstruídos com a auditoria física atual, não copiados da geometria anterior. Distâncias e coordenadas narrativas históricas foram substituídas por relações espaciais delimitadas. Comparações de pares que deixaram de diferir por apenas um detalhe são identificadas como origem documental, sem fingir um experimento controlado entre os mapas atuais.\n\n## Preservação das descobertas\n\nReexecução de ${proof.caseStatuses} casos nomeados: nenhum resultado alterado. Foram preservados ${proof.individualTargetPaths} percursos individuais vencedores e ${proof.fullTargetPaths} configurações conjuntas vencedoras, inclusive as sequências de espelhos e portais. A comparação usa a composição estrita da fase 35. O certificado completo está em tests/reflexos-spacious-editorial-proof.json.\n\nPermanecem os núcleos lógicos: reserva de chegada, revisão de acerto, escolha de saída, retorno útil, hipóteses entre cores e ângulo compartilhado. Menor incidência ou menor folga não aumenta a classificação editorial. As 1.938 perturbações registradas pela auditoria física final passam; esse resultado é amostrado, não uma garantia de toda a região contínua de controles.\n\n## Dez paredes novas, dez ablações\n\nCada barreira elimina um percurso adicional reproduzível que alcançava seu alvo sem ela. As chegadas narrativas originais e uma contraprova completa de conflito sobrevivem. A parede tem função espacial verificável, mas não é declarada necessária em toda solução possível, nem se afirma que todos os atalhos foram eliminados.\n\n| Fase | Cor do percurso bloqueado | Espelhos do percurso adicional | Ablação |\n|---|---|---|---|\n${wallRows}\n\nAs barreiras foram verificadas também contra os envelopes de interação: espelhos em rotação com alças, fontes, bordas de alvos e rótulos de portais. Isso complementa, sem substituir, a inspeção visual.\n\n## Limites\n\nA preservação vale para casos e itinerários nomeados. Não demonstra unicidade, mínimo de recursos, obrigatoriedade universal de paredes ou compartilhamento, equivalência de todo o contínuo ou dificuldade calibrada com jogadores. Registros antigos permanecem arquivados; as fichas atuais não transferem rascunhos ou conclusões para outras geometrias.\n`,
);
console.log(
  JSON.stringify({
    passed: true,
    statuses: proof.caseStatuses,
    individualPaths: proof.individualTargetPaths,
    fullPaths: proof.fullTargetPaths,
    concepts,
    patterns,
    walls: records.filter((r) => r.editorial.resources.walls).length,
  }),
);
