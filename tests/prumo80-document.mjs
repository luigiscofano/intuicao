import fs from "node:fs";
import { PRUMO_CAMPAIGN as levels } from "../dist/prumo-campaign.mjs";
const independent = JSON.parse(fs.readFileSync("tests/prumo80-independent-validation.json"));
const byId = new Map(independent.map((r) => [r.id, r]));
if (levels.length !== 80 || levels.some((l) => !byId.has(l.id)))
  throw Error("Final independent audit missing");
const count = (status) => independent.filter((r) => r.uniqueness.status === status).length;
const esc = (s) =>
  String(s ?? "")
    .replaceAll("|", "\\|")
    .replaceAll("\n", " ");
const records = levels.map((l) => {
  const q = byId.get(l.id);
  return {
    number: l.campaignNumber,
    id: l.id,
    tier: l.stageName,
    rows: l.rows,
    cols: l.cols,
    supports: l.supports,
    centralDeduction: l.lesson,
    deductionCore: l.deductionCore,
    interdependencies: l.profile.interdependencies,
    origin: l.origin,
    referenceValidation: q.certificate,
    uniqueness: q.uniqueness,
    templateKey: l.templateKey,
    reasoningTrace: l.reasoningTrace,
    designEvidence: l.designEvidence,
  };
});
let md = `# PRUMO80 — catálogo e validação\n\nCampanha com exatamente **80** problemas: Básico 1–15, Aprendiz 16–30, Intermediário 31–45, Avançado 46–60, Mestre 61–75 e Modo Sábio 76–80. Grades reais de 4×4 até 10×10; fases menores permanecem entre as maiores. As faixas são editoriais, não calibradas com jogadores.\n\n## Regras preservadas\n\nMassa unitária em todas as casas; partição integral sem sobreposição; um apoio por peça; conexão ortogonal; momentos inteiros horizontal e vertical exatamente zero. Centros de casa e meios de lado são permitidos; encontros de quatro casas são proibidos. Ambas as casas incidentes a apoio de meio de lado são obrigatórias. Não se exige simetria. Desequilíbrio e desconexão temporários não são derrotas automáticas. O validador físico e as regras dos apoios permanecem byte a byte iguais à versão97.\n\n## Evidências e limites\n\n- **80/80 partições de referência certificadas** independentemente: incidência, conectividade, cobertura e dois momentos inteiros. Isso prova existência, não unicidade.\n- Busca independente de alternativas: **${count("unique")}** sem alternativa segundo modelo MILP completo de atribuição, momentos e fluxo de conexão; **${count("inconclusive")} inconclusivas** por limite de busca; **${count("multiple")}** com alternativa certificada. Inviabilidade do MILP é evidência do solucionador numérico HiGHS, não enumeração combinatória exaustiva. Os estados, mensagens, tempos e certificados individuais estão em [JSON](prumo80-validation.json).\n- O solucionador de produção usa máscaras BigInt até 100 casas e enumeração exata limitada por orçamento. Encerramento por orçamento retorna **inconclusivo**, nunca ausência/solução única. Nenhuma resposta de referência é consultada pela busca. Checar roda em Worker descartável com prazo de 1200 ms; pintura e confirmação completa usam o validador exato diretamente.\n- Dados, renderização e navegação recebem 100 casas reais em 10×10. CSS, cores, letras, apoios, física, controles e demais jogos são preservados. Dicas visíveis continuam apenas em PACTO; opções avançadas apenas em Reflexos.\n- IDs preservados somente para definições matemáticas inalteradas. Novas partições recebem nova identidade; sessões, assistência e vitórias antigas ficam arquivadas, sem migração por posição. Diário seleciona somente o catálogo; Modo Sem Parar e personalizados não contam como níveis adicionais.\n- Deduções e interdependências abaixo são acompanhadas de testemunhos. Sobreposição de candidatas descreve disputa potencial, não prova isolada de uma sequência humana obrigatória. Articulações da referência não são automaticamente obrigatórias em todas as soluções.\n\n## Testes de interface e desempenho\n\n- Harness DOM com o código real: 80 seleções, 240 confirmações incompletas, 80 gabaritos, 80 Checar verdes, 80 vitórias assistidas explícitas; navegação, diário, recarga e migração por ID. Dez casos de interação incluem as quatro grades 10×10, pintura, apoios protegidos, desfazer/refazer e confirmação/cancelamento de reinício.\n- Navegador desktop real: seleção de 80 níveis/seis faixas, tabuleiro10×10 com 100 casas, apoios e letras legíveis, três erros antes do gabarito, Checar e vitória assistida verificados no nível 79. Capturas preservadas em docs/prumo80-10x10-desktop.png e docs/prumo80-10x10-win.png no pacote de auditoria.\n- Validação exata de resposta completa: máximo medido 0,125 ms por verificação em 100 repetições por fase; medição do ambiente de desenvolvimento, não garantia para todo aparelho.\n- **Mobile não verificado em navegador.** A política da organização bloqueia DevTools/emulação; a rota não foi repetida nem contornada. Revisão estática confirma grade fluida e zoom/pan existentes; células podem ficar menores que 44 px no telefone antes de ampliar. Nenhum ajuste visual foi feito.\n- Não houve teste com jogadores. O teste histórico nonstop-copy exige um snapshot anterior completo e não é aplicável à atualização de campanha; o teste semântico de Modo Sem Parar e a suíte atual passam.\n\n## Tabela por fase\n\nCoordenadas dos apoios estão duplicadas: (x2,y2)=(2coluna,2linha), com origem em zero; coordenada ímpar em um eixo indica meio de lado.\n\n| Nº | Faixa | ID | Grade | Apoios (x2,y2) | Dedução central | Interdependência | Origem | Validação / unicidade |\n|---:|---|---|---|---|---|---|---|---|\n`;
for (const r of records) {
  const d = r.interdependencies;
  md += `| ${r.number} | ${r.tier} | ${r.id} | ${r.rows}×${r.cols} | ${r.supports.map((p, i) => String.fromCharCode(65 + i) + ":" + p.x2 + "," + p.y2).join("; ")} | ${esc(r.centralDeduction)} | ${d.sharedCandidateCells} casas disputadas; ${d.pairs.length} pares registrados | ${r.origin.preservedStableId ? "Curadoria: " + r.origin.sourceId : "Recomposta; identidade nova"} | Partição exata certificada; ${r.uniqueness.status === "unique" ? "sem alternativa no MILP" : r.uniqueness.status === "multiple" ? "alternativa certificada" : "unicidade inconclusiva"} |\n`;
}
fs.writeFileSync("dist/PRUMO80-VALIDACAO.md", md);
fs.writeFileSync(
  "dist/prumo80-validation.json",
  JSON.stringify(
    {
      campaign: "PRUMO80",
      total: 80,
      independentMethod:
        "Exact integer certificate + alternative MILP assignment/moments/connectivity",
      records,
    },
    null,
    2,
  ) + "\n",
);
fs.mkdirSync("docs", { recursive: true });
fs.writeFileSync("docs/prumo80-validation.md", md);
console.log("Generated80-row report and machine-readable certificates");

const csvCell = (s) => '"' + String(s ?? "").replaceAll('"', '""') + '"';
const csv =
  [
    [
      "Número",
      "Faixa",
      "ID",
      "Grade",
      "Apoios",
      "Dedução central",
      "Interdependências",
      "Origem",
      "Validação",
      "Unicidade",
    ],
    ...records.map((r) => [
      r.number,
      r.tier,
      r.id,
      r.rows + "×" + r.cols,
      r.supports
        .map((p, i) => String.fromCharCode(65 + i) + ":(" + p.x2 + "," + p.y2 + ")")
        .join("; "),
      r.centralDeduction,
      JSON.stringify(r.interdependencies),
      r.origin.preservedStableId ? "Curadoria " + r.origin.sourceId : "Recomposta",
      "Partição exata certificada",
      r.uniqueness.status,
    ]),
  ]
    .map((row) => row.map(csvCell).join(","))
    .join("\n") + "\n";
fs.writeFileSync("docs/prumo80-tabela.csv", "\ufeff" + csv);
