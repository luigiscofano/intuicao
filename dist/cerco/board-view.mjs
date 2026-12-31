// O controlador escolhe o estado visível durante a animação; o desenho não muda os movimentos legais.
import { FAUNA_INFO } from "../fauna-info-content.mjs";
import { versusFrontIcon } from "../versus-mascot-art.mjs";
import { rulesPreviewMarkup } from "../rules-preview.mjs";
import { getCercoMap } from "./maps.mjs";

export const teamNames = ["Time Verde", "Time Amarelo"],
  marks = ["●", "◆"];
export const esc = (x) =>
  String(x).replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[c],
  );
export const coord = (cell, cols = 5) => `L${Math.floor(cell / cols) + 1}C${(cell % cols) + 1}`;
export function icon(id) {
  return versusFrontIcon(id, "ce-mascot");
}
export function piece(player, config, ghost = false) {
  return `<span class="ce-piece ce-team-${player}${ghost ? " ce-ghost" : ""}" aria-hidden="true">${icon(config.mascots[player])}<span class="ce-team-mark">${marks[player]}</span></span>`;
}

export function cercoRulesMarkup(state, rulesOpen) {
  return (
    `<aside id="ce-rules-sidebar" class="rules-sidebar" ${rulesOpen ? "" : "hidden"} aria-label="Regras e como jogar">${rulesPreviewMarkup("cerco")}<details class="rules-more"><summary>Pistas desta fase e controles</summary><h3>Cada passo fecha um caminho</h3><p class="ce-map-rule"><strong>Mapa: ${esc(getCercoMap(state).name)}.</strong> ${esc(getCercoMap(state).description)} Paredes naturais já começam bloqueadas, são neutras e nunca desaparecem. Espaços fora do contorno não` +
    ` são casas jogáveis.</p><div class="rules-body"><p>Mova uma peça sua uma casa para cima, baixo, esquerda` +
    ` ou direita. A casa que ela deixou vira uma barreira para os dois times. Quem começar a própria vez sem` +
    ` nenhum movimento perde.</p><p>O destino precisa estar vazio e sem barreira. Não há diagonais, saltos,` +
    ` captura nem passagem de vez. As seis peças permanecem no tabuleiro; os mascotes não mudam suas capacidades.</p>` +
    `<p><strong>Uma peça presa não encerra a partida.</strong> A derrota só ocorre quando nenhuma peça do` +
    ` time da vez pode se mover. Se ambos ficarem sem saída, vence quem fez a última jogada.</p><details class="rules-more">` +
    `<summary>Exemplo guiado · peça, destino e barreira</summary><div id="ce-example"></div></details><details` +
    ` class="rules-more"><summary>Controles e acessibilidade</summary><p>Setas percorrem as casas. Enter ou` +
    ` espaço seleciona uma peça ou destino; ative o mesmo destino de novo para mover. Escolha outra peça/destino,` +
    ` toque fora ou pressione Escape para cancelar a prévia. ● identifica Verde; ◆ identifica Amarelo.</p>` +
    `<p>Desfazer e refazer no amistoso exigem acordo. Contra o bot, desfazer volta à decisão humana. O competitivo` +
    ` não oferece desfazer, reinício em andamento ou recomendações estratégicas.</p></details><details class="rules-more">` +
    `<summary>Sobre o computador e o treino</summary><p>O bot usa as mesmas regras. Explorador escolhe uma` +
    ` ação legal; Intermediário observa vitórias e ameaças imediatas; Avançado explora mais respostas com` +
    ` orçamento limitado. A análise de mobilidade e regiões não é prova de vitória nem de equilíbrio.</p>` +
    `</details></div></details></aside>`
  );
}

export function cercoBoardMarkup({
  visibleState,
  state,
  config,
  map,
  stride,
  legal,
  targets,
  lastOrigin,
  selected,
  destination,
  focusCell,
  animation,
}) {
  return visibleState.board
    .map((occupant, cell) => {
      if (occupant === "outside") return '<span class="ce-map-hole" aria-hidden="true"></span>';
      if (occupant === "wall")
        return `<span class="ce-cell ce-natural-wall" role="img" aria-label="${coord(cell, map.cols)}. Parede natural permanente"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 23 9 10l13-4 7 15-7 6H10Z"/><path d="m9 10 8 7 5-11M17 17l5 10M17 17 4 23"/></svg></span>`;
      const futureOrigin = selected === cell && destination >= 0,
        preview = cell === destination,
        latestBarrier = occupant === "barrier" && cell === lastOrigin;
      let content =
        occupant === 0 || occupant === 1
          ? piece(occupant, config)
          : occupant === "barrier"
            ? `<span class="ce-barrier-mark" aria-hidden="true">${latestBarrier ? "×" : "—"}</span>`
            : '<span class="ce-empty" aria-hidden="true">·</span>';
      if (preview) content = piece(state.player, config, true);
      let label = `${coord(cell, map.cols)}. ${occupant === null ? "Casa vazia" : occupant === "barrier" ? "Barreira neutra" : `Peça do ${teamNames[occupant]}, ${FAUNA_INFO[config.mascots[occupant]]?.name}`}.`;
      if (selected === cell) label += " Peça selecionada.";
      if (targets.includes(cell)) label += " Destino legal.";
      if (futureOrigin) label += " Ficará bloqueada na confirmação.";
      if (latestBarrier) label += " Barreira da última jogada.";
      if (preview) label += " Prévia de destino.";
      return `<button type="button" data-ce-cell="${cell}" tabindex="${focusCell === cell ? 0 : -1}" aria-label="${esc(label)}" class="ce-cell${occupant === "barrier" ? " ce-barrier" : ""}${latestBarrier ? " ce-latest-barrier" : ""}${selected === cell ? " ce-selected" : ""}${targets.includes(cell) ? " ce-legal" : ""}${preview ? " ce-preview" : ""}${futureOrigin ? " ce-future-barrier" : ""}${animation?.move.from === cell ? " ce-moving-origin" : ""}" ${animation?.move.from === cell ? `style="--ce-dx:${((animation.move.to % map.cols) - (animation.move.from % map.cols)) * stride}px;--ce-dy:${(Math.floor(animation.move.to / map.cols) - Math.floor(animation.move.from / map.cols)) * stride}px"` : ""}>${content}${futureOrigin ? '<span class="ce-future-mark" aria-hidden="true">×</span>' : ""}</button>`;
    })
    .join("");
}
