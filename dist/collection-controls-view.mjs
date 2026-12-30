// HTML dos controles de jogo: as ações continuam ligadas pelo controlador.
import { collectionOptionSpec } from "./endless-collection.mjs";
import { COLLECTION_JSON_EXAMPLES, COLLECTION_JSON_HELP } from "./collection-json.mjs";
import { esc, COLORS } from "./collection-view-primitives.mjs";

export function collectionEndlessMarkup({ game, endless, duelMode, botDifficulty }) {
  const controls = collectionOptionSpec(game)
    .map((spec) => {
      const val = endless.options[spec.key];
      return spec.type === "checkbox"
        ? `<label><input type="checkbox" data-endless-option="${esc(spec.key)}" ${val ? "checked" : ""}> ${esc(spec.label)}</label>`
        : `<label>${esc(spec.label)} <select data-endless-option="${esc(spec.key)}">${spec.values
            .map(
              (v) =>
                `<option value="${esc(v)}" ${String(v) === String(val) ? "selected" : ""}>${esc(spec.key === "size" ? (typeof v === "number" ? `${v} × ${v}` : String(v).replace("x", " × ")) : v)}</option>`,
            )
            .join(
              "",
            )}</select>${spec.note ? `<small class="collection-small">${esc(spec.note)}</small>` : ""}</label>`;
    })
    .join("");
  return (
    `<details class="rules-card endless-settings endless-panel" open><summary>Modo Sem Parar · personalizar` +
    ` modo livre</summary><div class="rules-body"><p>Desafios gerados a partir de uma solução verificada.` +
    (` Acertou, começa outro. ${game === "pacto" ? "PACTO mantém 8 × 8: a cota de dois de cada um dos quatro símbolos exige oito casas por linha." : ""}${
      game === "desvio"
        ? "No duelo local, cada vitória inicia outro mapa. Contra o bot, uma derrota permite tentar o mesmo mapa novamente."
        : ""
    } Configurações e partida ficam neste navegador.</p>` +
      `<div class="collection-toolbar endless-options">${controls}${
        game === "desvio"
          ? `<label>Modo <select id="c-endless-duel-mode">${[
              ["local", "Dois jogadores locais"],
              ["competitive", "Duelo competitivo"],
              ["bot", "Contra o bot"],
              ["training", "Treino com análise"],
            ]
              .map(
                ([v, t]) =>
                  `<option value="${v}" ${duelMode === v ? "selected" : ""}>${t}</option>`,
              )
              .join("")}</select></label><label>Bot <select id="c-endless-bot-difficulty">${[
              ["easy", "Explorador"],
              ["medium", "Intermediário"],
              ["perfect", "Exato"],
            ]
              .map(
                ([v, t]) =>
                  `<option value="${v}" ${botDifficulty === v ? "selected" : ""}>${t}</option>`,
              )
              .join("")}</select></label>`
          : ""
      }</div>` +
      `<div class="collection-toolbar">` +
      `<button id="c-endless-apply">Aplicar opções e gerar</button>` +
      `<button`) +
    ` id="c-endless-new">Novo desafio</button></div><p class="collection-small">Alterar uma opção não muda` +
    ` a partida até clicar em Aplicar. Novo desafio não conta como vitória. Reiniciar preserva este desafio.` +
    ` ${game === "desvio" ? "" : "Pode haver mais de uma solução válida; todas são aceitas."}</p></div></details>`
  );
}

export function collectionNotes(game, duelMode) {
  return game === "elo"
    ? "Clique coloca, move ou remove um ponto. Shift + clique, clique direito ou X anota um descarte sem bloquear linhas. Arraste um ponto dentro da região; descarte em região fixa é permitido fora da pista."
    : game === "prumo"
      ? "Clique no apoio para selecionar. Clique pinta; clicar na mesma cor apaga. Arraste mantém a intenção inicial. Alt + clique ou toque prolongado escolhe a cor da casa. Apoios estão protegidos."
      : game === "pacto"
        ? "Clique alterna ○ → □ → △ → ◇ → vazio; Shift inverte. Teclas 1–4 definem; Shift + número anota. Espaço ou toque prolongado abre a paleta local."
        : `${
            duelMode === "competitive"
              ? "Duelo competitivo: sem desfazer nem análise de melhor jogada; dicas apenas de regras e turno."
              : duelMode === "bot"
                ? "Contra bot: desfazer retorna à sua decisão anterior."
                : duelMode === "training"
                  ? "Treino com análise permitida."
                  : "Amistoso local: desfazer exige acordo dos dois jogadores."
          } Primeiro clique seleciona; segundo na mesma casa confirma. Escape ou clique direito cancela.`;
}

export function collectionToolbarMarkup({ game, mode, selected, level }) {
  if (game === "desvio") return '<span id="c-turn"></span>';
  if (game === "prumo")
    return (
      `<span id="c-active-support">${selected < 0 ? "Escolha um apoio" : "Apoio ativo: " + String.fromCharCode(65 + selected)}</span>` +
      level.supports
        .map(
          (p, i) =>
            `<button data-value="${i}" aria-pressed="${selected === i}" style="--piece:${COLORS[i % COLORS.length]}">Apoio ${String.fromCharCode(65 + i)}</button>`,
        )
        .join("")
    );
  return game === "elo"
    ? `<button type="button" data-tool="value" aria-pressed="${mode === "value"}">● Pontos</button><button type="button" data-tool="pencil" aria-pressed="${mode === "pencil"}">× Descartes</button>`
    : "<span>Clique: ○ → □ → △ → ◇ → vazio</span>";
}

export function collectionStrategy(game) {
  return game === "elo"
    ? "Procure regiões com poucas direções possíveis; mantenha duas ligações por peça e evite circuitos separados. Ligações atravessam fronteiras, mas não podem atravessar outra peça sem parar."
    : game === "prumo"
      ? "Equilíbrio é massa × distância. Uma casa distante compensa várias próximas. Um apoio na borda exige uma peça nessa borda. A conectividade e as casas incidentes limitam as compensações."
      : game === "pacto"
        ? "Conte as cotas. Uma dupla fechada exclui o mesmo símbolo de suas vizinhas externas. Quando só resta um lugar para o parceiro, ele é obrigatório."
        : "Pense no destino que você entrega. Enviar para uma linha ou coluna vazia vence. No treino, analise posições e volte no replay. O bot exato resolve o estado por busca completa com memoização; isso não torna os mapas neutros.";
}

export function collectionImportMarkup(game, gameName) {
  const example = COLLECTION_JSON_EXAMPLES[game],
    help = [].concat(COLLECTION_JSON_HELP[game] ?? []);
  return (
    `<details class="level-json-import json-import-disclosure" aria-labelledby="c-import-title"><summary id="c-import-title">Adicionar` +
    ` seu próprio nível em JSON</summary><p>Escolha um arquivo do jogo ${gameName}. A verificação acontece neste navegador, sem envio automático. Níveis personalizados não alteram as` +
    ` conclusões da campanha.</p><label class="file-button">Importar fase JSON<input id="c-import" type="file"` +
    ` accept="application/json,.json" aria-describedby="c-import-help c-import-status"></label><p id="c-import-help"` +
    ` class="collection-small">Máximo de 200 KB. Use o modelo deste jogo; um arquivo inválido não substitui` +
    (` sua partida anterior.</p>` +
      `<details>` +
      `<summary>Formato e exemplo de ${gameName}</summary>${help.map((text) => `<p>${esc(text)}</p>`).join("")}` +
      `<pre>${esc(JSON.stringify(example, null, 2))}</pre>` +
      `<button id="c-import-example" type="button">Baixar exemplo JSON</button>` +
      `</details>` +
      `<details>` +
      `<summary>Colar`) +
    ` JSON</summary><label for="c-import-json">Dados do nível personalizado</label><textarea id="c-import-json"` +
    ` rows="10" spellcheck="false" maxlength="200000"></textarea><button id="c-import-paste" type="button">Verificar` +
    ` e jogar JSON</button></details><p id="c-import-status" role="status" aria-live="polite"></p></details>`
  );
}

export function collectionAdvancedMarkup(game) {
  return (
    `<h3>Opções avançadas</h3>` +
    `<p>Editor local.${
      game === "elo"
        ? " A importação e verificação de fases personalizadas de ELO fica limitada a 7 × 7; a campanha ampla usa validação própria."
        : ""
    } Edite as pistas, regiões, apoios ou setas no JSON. ${
      game === "desvio"
        ? "Mapas de DESVIO mantêm até 16 casas e suas regras de turno."
        : "O verificador busca até duas soluções com orçamento limitado antes de permitir uma fase personalizada. Uma busca inconclusiva não afirma ausência ou unicidade."
    }</p>` +
    `<label for="c-editor-json">Dados da fase</label>` +
    `<textarea id="c-editor-json" rows="14" spellcheck="false">` +
    `</textarea>${game === "prumo" ? '<button id="c-derive">Derivar apoios da pintura</button>' : ""}` +
    `<button id="c-editor-check">Verificar fase</button>` +
    `<button id="c-editor-play">Jogar fase editada</button>` +
    `<p id="c-editor-result" role="status"></p><button id="c-export">Exportar fase JSON</button><button id="c-stats">Exportar` +
    ` métricas locais</button><p>Sem upload automático. Métricas ficam neste navegador; não há contas, ranking` +
    ` ou sincronização.</p>`
  );
}
