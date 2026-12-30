import {
  availableDailyDay,
  duelDailyMap,
  dailyDuelSession,
  saveDailyDuel,
  dateLabel,
} from "../daily-archive.mjs";
import { prefersReducedUIMotion } from "../ui-motion.mjs";
import {
  renderMapSelection,
  bindMapSelection,
  terrainMapPreview,
} from "../versus/map-selection.mjs";
import {
  createCercoMissionRound,
  invalidateCercoMissionRound,
  observeCercoMission,
} from "../achievements/approved-collection.mjs";
import { recordMissionUnlocks } from "../achievements/mission-store.mjs";
import { legacyVersusMissionUnlocks } from "../achievements/legacy-versus-missions.mjs";
import { writeProgress } from "../progress-write-guard.mjs";
// Preparação e interface de CERCO: seleção, movimentos, bot, dicas e resultado.
import {
  createCerco,
  legalCercoMoves,
  applyCercoMove,
  previewCercoMove,
  undoCerco,
  redoCerco,
  resetCerco,
  rematchCerco,
  restoreCerco,
  serializeCerco,
  CERCO_ISOLATED_EXAMPLE,
} from "./engine.mjs";
import {
  CERCO_MAPS,
  getCercoMap,
  CERCO_GRID_SIZES,
  getCercoMapsForSize,
  getCercoMapVariant,
} from "./maps.mjs";
import { createCercoSearch } from "./service.mjs";
import { createRestartConfirmation } from "../restart-confirmation.mjs";
import { rulesPreviewMarkup } from "../rules-preview.mjs";
import { renderVersusVictory } from "../versus-victory.mjs";
import { createDuelResultLayout } from "../duel-result-layout.mjs";
import { bindMiddleConfirm } from "../middle-confirm.mjs";
import { FAUNA_ART } from "../fauna-art.mjs";
import { versusFrontIcon } from "../versus-mascot-art.mjs";
import { FAUNA_INFO } from "../fauna-info-content.mjs";
export const CERCO_STORAGE_KEY = "intuicao.cerco.v1";
const teamNames = ["Time Verde", "Time Amarelo"],
  marks = ["●", "◆"];
const modes = ["local", "competitive", "bot", "training"],
  difficulties = ["beginner", "intermediate", "strong"];
const ids = FAUNA_ART.map((a) => a.id),
  esc = (x) =>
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
const coord = (cell, cols = 5) => `L${Math.floor(cell / cols) + 1}C${(cell % cols) + 1}`;
const defaultConfig = () => ({
  mode: "local",
  difficulty: "intermediate",
  mascots: [
    ids.includes("coral") ? "coral" : ids[0],
    ids.includes("piranha") ? "piranha" : ids[1] || ids[0],
  ],
});
function validConfig(c) {
  return (
    c &&
    modes.includes(c.mode) &&
    difficulties.includes(c.difficulty) &&
    Array.isArray(c.mascots) &&
    c.mascots.length === 2 &&
    c.mascots.every((id) => ids.includes(id))
  );
}
function icon(id) {
  return versusFrontIcon(id, "ce-mascot");
}
function piece(player, config, ghost = false) {
  return `<span class="ce-piece ce-team-${player}${ghost ? " ce-ghost" : ""}" aria-hidden="true">${icon(config.mascots[player])}<span class="ce-team-mark">${marks[player]}</span></span>`;
}
export function initCerco() {
  const host = document.getElementById("cerco"),
    $ = (id) => host.querySelector("#" + id),
    restart = createRestartConfirmation("restart-cerco"),
    search = createCercoSearch();
  const resultLayout = createDuelResultLayout(host, "ce");
  let missionRound = createCercoMissionRound();
  let state = null,
    config = defaultConfig(),
    screen = "selection",
    active = false,
    rulesOpen = true,
    selected = -1,
    destination = -1,
    focusCell = 0,
    message = "",
    hint = "",
    hintTier = 0,
    thinking = false,
    animation = null,
    timer = null,
    revision = 0,
    matchId = "",
    invalidSave = false,
    storageWarning = false,
    middle = null,
    tutorialStep = 0,
    selectedMap = "classic",
    playConfig = null,
    preparationApproved = false,
    dailyRun = null;
  try {
    const raw = JSON.parse(localStorage.getItem(CERCO_STORAGE_KEY) || "null");
    if (raw) {
      const loaded = raw.version === 1 && validConfig(raw.config) ? restoreCerco(raw.state) : null;
      if (loaded && typeof raw.matchId === "string" && raw.matchId) {
        state = loaded;
        selectedMap = getCercoMap(loaded).id;
        config = structuredClone(raw.config);
        playConfig = structuredClone(config);
        matchId = raw.matchId;
        screen = raw.lastView?.screen === "play" ? "play" : "selection";
      } else invalidSave = true;
    }
  } catch {
    invalidSave = true;
  }
  const botTurn = () => config.mode === "bot" && state?.player === 1 && !state.over;
  // Persiste os dados da partida no armazenamento do navegador.
  function persist() {
    if (!state || invalidSave) return;
    if (dailyRun) {
      const record = {
        version: 1,
        config: playConfig || config,
        state: JSON.parse(serializeCerco(state)),
        matchId,
        lastView: { active, screen },
      };
      storageWarning = !saveDailyDuel("cerco", dailyRun.day, dailyRun.mapId, record, state.over);
      if ($("ce-save-warning")) $("ce-save-warning").hidden = !storageWarning;
      return;
    }
    try {
      writeProgress(
        localStorage,
        CERCO_STORAGE_KEY,
        JSON.stringify({
          version: 1,
          config: playConfig || config,
          state: JSON.parse(serializeCerco(state)),
          matchId,
          lastView: { active, screen },
        }),
      );
      storageWarning = false;
    } catch {
      storageWarning = true;
    }
    if ($("ce-save-warning")) $("ce-save-warning").hidden = !storageWarning;
  }
  function cancelWork() {
    resultLayout.cancel();
    revision++;
    search.cancel();
    thinking = false;
    clearTimeout(timer);
    timer = null;
    animation = null;
    middle?.cancel();
    host.querySelectorAll(".versus-victory").forEach((node) => node.remove());
  }
  function clearSelection() {
    selected = -1;
    destination = -1;
    hint = "";
    hintTier = 0;
  }
  function newId() {
    return `cerco-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
  // Monta a preparação da partida e as opções de seleção.
  function leaveDaily() {
    if (!dailyRun) return;
    persist();
    ({ state, config, playConfig, matchId, selectedMap, invalidSave, missionRound } =
      dailyRun.normal);
    dailyRun = null;
  }
  host.addEventListener("intuicao:daily-duel", (event) => {
    const day = event.detail?.day;
    if (
      event.detail?.game !== "cerco" ||
      !active ||
      screen !== "selection" ||
      !availableDailyDay("cerco", day)
    )
      return;
    leaveDaily();
    const map = duelDailyMap("cerco", day, CERCO_MAPS);
    if (!map) return;
    dailyRun = {
      day,
      mapId: map.id,
      normal: { state, config, playConfig, matchId, selectedMap, invalidSave, missionRound },
    };
    selectedMap = map.id;
    config = defaultConfig();
    invalidSave = false;
    const saved = dailyDuelSession("cerco", day, map.id);
    try {
      state = saved ? restoreCerco(saved.state) : null;
    } catch {
      state = null;
    }
    if (!state || getCercoMap(state).id !== map.id) state = createCerco(0, map.id);
    if (saved && state && validConfig(saved.config) && saved.config.mode === "local")
      config = structuredClone(saved.config);
    missionRound = createCercoMissionRound();
    matchId = typeof saved?.matchId === "string" && saved.matchId ? saved.matchId : newId();
    enterPlay();
  });
  function renderSelection({ customizing = false } = {}) {
    leaveDaily();
    middle?.destroy();
    middle = null;
    host.innerHTML =
      `<div class="level-screen ce-selection"><h2 id="ce-selection-title" tabindex="-1">CERCO ·</h2><p>Faça a última jogada: quem ficar sem movimentos na sua vez perde.</p>${state && !state.over && !invalidSave ? '<section class="ce-resume-card" aria-labelledby="ce-resume-question"><p id="ce-resume-question">Deseja retomar a partida interrompida?</p><button id="ce-resume" type="button">Retomar partida interrompida</button></section>' : ""}<section class="ce-quick-start" aria-labelledby="ce-quick-title"><h3 id="ce-quick-title">Partida rápida` +
      ` · Clássico 5 × 5</h3><p>O Verde começa. No modo solo, o bot é intermediário.</p><div class="ce-quick-actions">` +
      `<button id="ce-quick-bot" type="button" class="primary">Contra o bot</button><button id="ce-quick-local"` +
      ` type="button">Duas pessoas neste dispositivo</button></div></section><details id="ce-customize" class="ce-customize"` +
      ` ${customizing ? "open" : ""}><summary id="ce-customize-toggle">Personalizar partida</summary>${renderMapSelection({ id: "cerco", maps: CERCO_MAPS, selectedId: selectedMap, preview: terrainMapPreview, note: "● Jogador 1 · ◆ Jogador 2. Pedras são paredes fixas; recortes ficam fora do tabuleiro." })}<div class="ce-setup-teams">${teamNames.map((name, p) => `<section class="ce-setup-team ce-team-${p}"><strong>${marks[p]} ${name}</strong><div id="ce-mascot-preview-${p}" class="ce-setup-piece">${piece(p, config)}</div><label>Mascote<select id="ce-mascot-${p}" aria-label="Mascote do ${name}">${FAUNA_ART.map((a) => `<option value="${a.id}" ${config.mascots[p] === a.id ? "selected" : ""}>${esc(FAUNA_INFO[a.id]?.name || a.id)}</option>`).join("")}</select></label></section>`).join("")}</div><div class="collection-toolbar ce-setup-controls"><label>Modo <select id="ce-mode"><option value="local" ${config.mode === "local" ? "selected" : ""}>Dois jogadores locais</option><option value="competitive" ${config.mode === "competitive" ? "selected" : ""}>Duelo local competitivo</option><option value="bot" ${config.mode === "bot" ? "selected" : ""}>Contra o bot</option><option value="training" ${config.mode === "training" ? "selected" : ""}>Treino com análise</option></select></label><label id="ce-difficulty-label" ${config.mode === "bot" ? "" : "hidden"}>Bot <select id="ce-difficulty"><option value="beginner" ${config.difficulty === "beginner" ? "selected" : ""}>Explorador</option><option value="intermediate" ${config.difficulty === "intermediate" ? "selected" : ""}>Intermediário</option><option value="strong" ${config.difficulty === "strong" ? "selected" : ""}>Avançado · busca limitada</option></select></label><button id="ce-start" class="primary">Iniciar partida</button>` +
      `</div><p class="collection-small">Mascotes são apenas visuais e podem ser iguais. Começa o Time Verde.` +
      ` Contra o bot, você controla o Verde.</p></details>${rulesPreviewMarkup("cerco")}${invalidSave ? '<p role="status">O registro de CERCO é inválido ou incompatível. Ele foi preservado; iniciar uma nova partida o substituirá. Outros jogos não foram alterados.</p>' : ""}</div>`;
    bindMapSelection(host, {
      maps: CERCO_MAPS,
      selectedId: selectedMap,
      onSelect(map) {
        selectedMap = map.id;
        // Trocar de mapa não deve recolher as opções que o jogador está editando.
        renderSelection({ customizing: true });
      },
    });
    for (let p = 0; p < 2; p++)
      $("ce-mascot-" + p).onchange = (e) => {
        config = {
          ...config,
          mascots: config.mascots.map((id, i) => (i === p ? e.target.value : id)),
        };
        $("ce-mascot-preview-" + p).innerHTML = piece(p, config);
      };
    $("ce-mode").onchange = (e) => {
      config = { ...config, mode: e.target.value };
      $("ce-difficulty-label").hidden = config.mode !== "bot";
    };
    $("ce-difficulty").onchange = (e) => {
      config = { ...config, difficulty: e.target.value };
    };
    if ($("ce-resume"))
      $("ce-resume").onclick = () => {
        config = structuredClone(playConfig || config);
        selectedMap = getCercoMap(state).id;
        enterPlay();
      };
    $("ce-quick-bot").onclick = () =>
      startMatch("classic", { ...config, mode: "bot", difficulty: "intermediate" });
    $("ce-quick-local").onclick = () => startMatch("classic", { ...config, mode: "local" });
    $("ce-start").onclick = () => startMatch(selectedMap, config);
  }
  // Os atalhos passam pela mesma proteção de partida salva que a preparação completa.
  function startMatch(mapId, nextConfig) {
    if (
      state &&
      !state.over &&
      !preparationApproved &&
      !globalThis.confirm?.(
        "Iniciar uma nova partida descarta as jogadas da partida salva. Deseja continuar?",
      )
    )
      return;
    cancelWork();
    selectedMap = mapId;
    config = nextConfig;
    state = createCerco(0, selectedMap);
    missionRound = createCercoMissionRound();
    matchId = newId();
    invalidSave = false;
    enterPlay();
  }
  // Abre a área de jogo com a configuração escolhida.
  function enterPlay({ rematch = false } = {}) {
    playConfig = structuredClone(config);
    preparationApproved = false;
    cancelWork();
    restart.dismiss();
    active = true;
    host.hidden = false;
    screen = "play";
    // A revanche dá continuidade ao duelo, inclusive à preferência de ajuda.
    if (!rematch) rulesOpen = true;
    clearSelection();
    focusCell = state.board.findIndex((v) => v === state.player);
    if (focusCell < 0) focusCell = 0;
    message = "";
    renderPlay();
    persist();
    $("ce-title")?.focus({ preventScroll: !rematch });
    scheduleBot();
  }
  // Monta as orientações e exemplos de regras apresentados na partida.
  function rulesMarkup() {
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
  function renderPlay() {
    resultLayout.beforeReplace();
    middle?.destroy();
    middle = null;
    host.innerHTML =
      `<div class="collection-lab ce-lab"><button id="ce-new" class="quiet" ${config.mode === "competitive" && !state.over ? "disabled" : ""}>← Nova partida</button><div class="lab-heading"><div><h2 id="ce-title" tabindex="-1">CERCO ·</h2><p class="ce-objective">Faça a última jogada. <span class="ce-active-map">${esc(getCercoMap(state).name)} · ${getCercoMap(state).rows} × ${getCercoMap(state).cols}</span></p>${dailyRun ? `<p id="ce-stage-label" data-campaign-level-name="Partida local">Diário · ${dateLabel(dailyRun.day)}</p>` : ""}</div></div><div class="collection-workspace ce-workspace"><div class="collection-surface experiment ce-surface"><div class="stage-tools">${config.mode !== "competitive" ? '<button id="ce-undo" aria-label="Desfazer" title="Desfazer">↶</button><button id="ce-redo" aria-label="Refazer" title="Refazer">↷</button><button id="ce-reset" class="action-reset">↺ Reiniciar</button>' : '<span class="collection-small">Duelo competitivo</span>'}<details id="ce-rules-panel" class="rules-card" ${rulesOpen ? "open" : ""}><summary id="ce-rules" aria-controls="ce-rules-sidebar" aria-expanded="${rulesOpen}"><span>Regras e como jogar</span><span class="rules-show">Mostrar</span><span class="rules-hide">Ocultar</span>` +
      `</summary></details></div><div id="ce-teams" class="ce-teams"></div><p id="ce-turn" class="ce-turn" aria-live="polite"` +
      ` aria-atomic="true"></p><div class="ce-duel-layout" data-ce-size="${getCercoMap(state).rows}" style="--ce-board-max:${374 + (getCercoMap(state).rows - 5) * 62}px"><div class="ce-play-column"><div id="ce-board-wrap" class="collection-board-wrap experiment ce-board-wrap">` +
      `<div id="ce-board" class="collection-board ce-board" role="group" aria-label="Tabuleiro CERCO, ${esc(getCercoMap(state).name)}, ${getCercoMap(state).rows} linhas e ${getCercoMap(state).cols} colunas" style="--ce-cols:${getCercoMap(state).cols}"></div></div><div class="ce-board-extras"><p id="ce-status" class="ce-status" role="status" aria-live="polite" aria-atomic="true"></p>${config.mode === "training" ? '<div class="ce-help"><button id="ce-hint" class="action-hint">✦ Explicar posição</button><p id="ce-hint-text" class="hint" role="status"></p></div>' : ""}</div></div><div id="ce-result"></div></div><p id="ce-save-warning" role="status" ${storageWarning ? "" : "hidden"}>Não foi possível salvar neste navegador. A partida pode continuar nesta página.</p></div>${rulesMarkup()}</div></div>`;
    $("ce-new").onclick = newPreparation;
    if ($("ce-undo")) $("ce-undo").onclick = () => travel(false);
    if ($("ce-redo")) $("ce-redo").onclick = () => travel(true);
    if ($("ce-reset")) $("ce-reset").onclick = requestReset;
    $("ce-rules-panel").ontoggle = () => {
      rulesOpen = $("ce-rules-panel").open;
      $("ce-rules-sidebar").hidden = !rulesOpen;
      $("ce-rules").setAttribute("aria-expanded", String(rulesOpen));
    };
    if ($("ce-hint")) $("ce-hint").onclick = requestHint;
    $("ce-board").onclick = (e) => {
      const b = e.target.closest("[data-ce-cell]");
      if (b) choose(+b.dataset.ceCell);
    };
    $("ce-board").onkeydown = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const b = e.target.closest("[data-ce-cell]");
      if (!b) return;
      if (e.repeat && ["Enter", " "].includes(e.key)) {
        e.preventDefault();
        return;
      }
      const map = getCercoMap(state),
        directions = {
          ArrowLeft: [0, -1],
          ArrowRight: [0, 1],
          ArrowUp: [-1, 0],
          ArrowDown: [1, 0],
        },
        step = directions[e.key];
      if (step) {
        e.preventDefault();
        let row = Math.floor(+b.dataset.ceCell / map.cols),
          col = +b.dataset.ceCell % map.cols;
        for (;;) {
          row += step[0];
          col += step[1];
          if (row < 0 || row >= map.rows || col < 0 || col >= map.cols) break;
          const cell = row * map.cols + col;
          if (!map.outside.includes(cell) && !map.walls.includes(cell)) {
            focusCell = cell;
            break;
          }
        }
        restoreFocus(true);
      }
    };
    middle = bindMiddleConfirm($("ce-board"), {
      enabled: () => active && !animation && !thinking && destination >= 0 && !state.over,
      onConfirm: confirm,
    });
    renderBoard();
    renderMeta();
    renderTutorial();
  }
  function restoreFocus(focus = false) {
    host
      .querySelectorAll("[data-ce-cell]")
      .forEach((b) => (b.tabIndex = +b.dataset.ceCell === focusCell ? 0 : -1));
    if (focus) host.querySelector(`[data-ce-cell="${focusCell}"]`)?.focus({ preventScroll: true });
  }
  // Desenha o tabuleiro e associa os controles às ações da partida.
  function renderBoard() {
    const board = $("ce-board");
    if (!board) return;
    const map = getCercoMap(state),
      gap = parseFloat(getComputedStyle(board).columnGap) || 0,
      stride = (board.clientWidth - (map.cols - 1) * gap) / map.cols + gap,
      hadFocus = board.contains(document.activeElement),
      legal = legalCercoMoves(state),
      targets = legal.filter((m) => m.from === selected).map((m) => m.to);
    // Durante a animação, o destaque acompanha o mesmo estado que está desenhado.
    const visibleState = animation?.before ?? state;
    const lastOrigin = visibleState.history.at(-1)?.from;
    board.setAttribute("aria-busy", String(!!animation || thinking));
    board.innerHTML = visibleState.board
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
    if (hadFocus) restoreFocus(true);
  }
  function renderMeta({ celebrate = false } = {}) {
    if (!$("ce-teams")) return;
    // A troca de turno só aparece quando o tabuleiro termina de mostrar a jogada.
    const visibleState = animation?.before ?? state;
    const activeTeam = visibleState.over ? null : visibleState.player;
    const againstBot = config.mode === "bot";
    const turnBadge = !againstBot
      ? "Vez"
      : activeTeam === 0
        ? "Sua vez"
        : thinking
          ? "Bot pensando"
          : "Vez do bot";
    $("ce-teams").innerHTML = teamNames
      .map((name, p) => {
        const current = p === activeTeam;
        return `<div class="ce-team-card ce-team-${p}${current ? " ce-current" : ""}">${piece(p, config)}<div class="ce-team-name"><strong>${marks[p]} ${name}</strong><span class="ce-turn-badge" aria-hidden="true">${current ? turnBadge : ""}</span></div></div>`;
      })
      .join("");
    const turnText = visibleState.over
      ? `${teamNames[visibleState.winner]} venceu!`
      : againstBot
        ? activeTeam === 0
          ? "Sua vez: Time Verde"
          : thinking
            ? "Bot do Time Amarelo está pensando…"
            : "Vez do bot: Time Amarelo"
        : `Vez do ${teamNames[activeTeam]}`;
    const turn = $("ce-turn");
    if (turn.textContent !== turnText) turn.textContent = turnText;
    if (!animation) {
      const status = $("ce-status");
      const statusText =
        message ||
        (state.over
          ? `${teamNames[state.winner]} venceu. A partida terminou.`
          : "Selecione uma peça sua e depois um destino destacado. Toque duas vezes no destino para mover.");
      if (status.textContent !== statusText) status.textContent = statusText;
    }
    const hasHumanPast = state.history.some((_, i) => (state.starter + i) % 2 === 0);
    if ($("ce-undo"))
      $("ce-undo").disabled =
        selected < 0 && (!state.history.length || (config.mode === "bot" && !hasHumanPast));
    if ($("ce-redo")) $("ce-redo").disabled = selected < 0 && !state.future.length;
    if ($("ce-hint")) {
      $("ce-hint").disabled = state.over || !!animation || thinking;
      $("ce-hint-text").textContent = hint;
    }
    if ($("ce-new")) $("ce-new").disabled = config.mode === "competitive" && !state.over;
    const result = $("ce-result");
    result.innerHTML = "";
    if (!state.over || animation) {
      resultLayout.update(false);
      return;
    }
    const lost = config.mode === "bot" && state.winner === 1;
    const nextMatch = dailyRun ? createCerco(0, dailyRun.mapId) : rematchCerco(state);
    const nextStarter = nextMatch.starter;
    const nextPlayer =
      config.mode === "bot"
        ? nextStarter === 0
          ? "Você começa pelo Time Verde."
          : "O bot começa pelo Time Amarelo."
        : `${teamNames[nextStarter]} começa.`;
    result.innerHTML =
      `
      <div id="ce-victory"></div>
      <div class="result-badge ce-result-badge${lost ? " ce-result-loss" : ""}">
        <div><strong>${teamNames[state.winner]} venceu${lost ? "." : "!"}</strong>
          <span>${teamNames[1 - state.winner]} começou a vez sem movimentos.${lost ? " Você pode experimentar outra sequência." : ""}</span></div>
      </div>
      <p id="ce-rematch-note" class="ce-rematch-note"><strong>${nextPlayer}</strong> Mesmo mapa, modo e mascotes.</p>
      <div class="level-actions">
        <button id="ce-rematch" type="button" class="primary" aria-describedby="ce-rematch-note">Revanche</button>
        <button id="ce-retry" type="button" class="quiet" title="Jogar de novo com o mesmo time começando">Repetir` +
      ` abertura</button>
        <button id="ce-new-result" type="button" class="quiet">Trocar configuração</button>
      </div>`;
    $("ce-retry").onclick = resetNow;
    $("ce-rematch").onclick = () => {
      cancelWork();
      state = nextMatch;
      missionRound = createCercoMissionRound();
      matchId = newId();
      enterPlay({ rematch: true });
    };
    $("ce-new-result").onclick = newPreparation;
    renderVersusVictory($("ce-victory"), {
      game: "cerco",
      winnerName: teamNames[state.winner],
      owner: state.winner,
      emblem: piece(state.winner, config),
      lost,
      animate: celebrate,
      mode: config.mode,
      mascot: config.mascots[state.winner],
      resultKey: state,
    });
    resultLayout.update(true);
  }
  // Seleciona uma jogada para exibir sua prévia antes da confirmação.
  function choose(cell) {
    const map = getCercoMap(state);
    if (thinking && config.mode === "training") {
      revision++;
      search.cancel();
      thinking = false;
    }
    if (animation || thinking || botTurn() || restart.isOpen || state.over) return;
    focusCell = cell;
    if (state.board[cell] === state.player) {
      if (selected === cell) {
        cancelPreview();
        return;
      }
      search.cancel();
      hint = "";
      hintTier = 0;
      selected = cell;
      destination = -1;
      message = legalCercoMoves(state).some((m) => m.from === cell)
        ? "Escolha um destino destacado. A casa de origem ficará bloqueada."
        : "Esta peça está presa. Você pode escolher outra peça do seu time.";
      renderBoard();
      renderMeta();
      restoreFocus(true);
      return;
    }
    const move = { from: selected, to: cell };
    if (
      selected >= 0 &&
      legalCercoMoves(state).some((m) => m.from === move.from && m.to === move.to)
    ) {
      if (destination === cell) {
        confirm();
        return;
      }
      destination = cell;
      previewCercoMove(state, move);
      message = `Prévia: ${coord(selected, map.cols)} → ${coord(cell, map.cols)}. ${coord(selected, map.cols)} ficará bloqueada para os dois times. Toque novamente no destino para mover.`;
      renderBoard();
      renderMeta();
      restoreFocus(true);
      return;
    }
    message =
      state.board[cell] === "barrier"
        ? "Esta casa é uma barreira. Escolha um destino livre destacado."
        : state.board[cell] !== null
          ? "Essa peça pertence ao outro time. Selecione uma peça sua."
          : selected < 0
            ? "Primeiro selecione uma peça do seu time."
            : "O destino precisa ser uma casa vizinha livre, sem diagonais.";
    renderMeta();
    restoreFocus(true);
  }
  function cancelPreview() {
    if (animation || thinking) return;
    clearSelection();
    message = "Prévia cancelada. O tabuleiro não mudou.";
    renderBoard();
    renderMeta();
    restoreFocus(true);
  }
  function commit(move, { computer = false } = {}) {
    if (
      state.over ||
      animation ||
      restart.isOpen ||
      !active ||
      host.hidden ||
      (!computer && botTurn())
    )
      return;
    const before = state;
    let resolved;
    try {
      resolved = applyCercoMove(state, move, {
        expectedPlayer: state.player,
        expectedTurn: state.turn,
      });
    } catch (error) {
      message = error.message;
      renderMeta();
      return;
    }
    cancelWork();
    state = resolved.state;
    clearSelection();
    // O bot e as navegações no histórico não desbloqueiam missões humanas.
    if (!computer)
      recordMissionUnlocks(
        legacyVersusMissionUnlocks("cerco", {
          confirmed: true,
          computer,
          mode: config.mode,
          before,
          after: state,
          legalBefore: legalCercoMoves(before),
          opponentMovesBefore: legalCercoMoves(before, 1 - before.player),
          opponentMovesAfter: legalCercoMoves(state, 1 - before.player),
        }),
      );
    recordMissionUnlocks(
      observeCercoMission(missionRound, {
        confirmed: true,
        computer,
        mode: config.mode,
        before,
        after: state,
        legalBefore: legalCercoMoves(before),
      }),
    );
    message = `${teamNames[before.player]}: ${coord(move.from, getCercoMap(state).cols)} → ${coord(move.to, getCercoMap(state).cols)}. A origem virou barreira.${state.over ? ` ${teamNames[state.winner]} venceu.` : ""}`;
    persist();
    const token = revision,
      sameMatch = matchId;
    if (prefersReducedUIMotion(document, globalThis)) {
      renderBoard();
      renderMeta();
      restoreFocus(!computer);
      scheduleBot();
      return;
    }
    animation = { before, move };
    renderBoard();
    renderMeta();
    timer = setTimeout(() => {
      if (token !== revision || sameMatch !== matchId || !active || host.hidden) return;
      animation = null;
      timer = null;
      renderBoard();
      renderMeta({ celebrate: true });
      restoreFocus(!computer);
      scheduleBot();
    }, 340);
  }
  // Executa a confirmação solicitada usando as regras e a sessão atuais.
  function confirm() {
    if (destination < 0 || thinking || animation) return;
    commit({ from: selected, to: destination });
  }
  // Agenda a resposta do bot e descarta resultados que perderam a validade.
  async function scheduleBot() {
    if (
      !active ||
      host.hidden ||
      screen !== "play" ||
      !botTurn() ||
      animation ||
      thinking ||
      restart.isOpen
    )
      return;
    thinking = true;
    const origin = state,
      token = revision,
      id = matchId;
    renderMeta();
    try {
      const result = await search.search(origin, {
        difficulty: config.difficulty,
        nodeBudget:
          config.difficulty === "strong"
            ? 18000
            : config.difficulty === "intermediate"
              ? 2500
              : 128,
        seed: state.turn + state.starter * 31,
      });
      if (
        token !== revision ||
        id !== matchId ||
        state !== origin ||
        !active ||
        host.hidden ||
        !botTurn()
      )
        return;
      thinking = false;
      if (result.move) commit(result.move, { computer: true });
      else {
        message = "O computador não encontrou uma jogada. Tente novamente.";
        renderMeta();
      }
    } catch (error) {
      if (token !== revision || state !== origin || !active || error.name === "AbortError") return;
      thinking = false;
      message = "A busca foi interrompida. Use Tentar novamente para o computador.";
      renderMeta();
      const retry = document.createElement("button");
      retry.textContent = "Tentar novamente";
      retry.onclick = () => {
        retry.remove();
        scheduleBot();
      };
      $("ce-status").append(" ", retry);
    }
  }
  function travel(redo) {
    if (
      config.mode !== "competitive" &&
      selected >= 0 &&
      !animation &&
      !thinking &&
      !restart.isOpen
    ) {
      cancelPreview();
      return;
    }
    if (
      config.mode === "competitive" ||
      restart.isOpen ||
      !(redo ? state.future : state.history).length
    )
      return;
    if (
      config.mode === "local" &&
      !globalThis.confirm?.(
        `Os dois jogadores concordam em ${redo ? "refazer" : "desfazer"} esta jogada?`,
      )
    )
      return;
    cancelWork();
    invalidateCercoMissionRound(missionRound);
    state = redo ? redoCerco(state) : undoCerco(state);
    if (config.mode === "bot") {
      while (state.player !== 0 && !state.over && (redo ? state.future : state.history).length)
        state = redo ? redoCerco(state) : undoCerco(state);
    }
    clearSelection();
    message = redo ? "Jogada refeita." : "Histórico restaurado.";
    persist();
    renderBoard();
    renderMeta();
    restoreFocus(true);
    scheduleBot();
  }
  function resetNow() {
    cancelWork();
    state = resetCerco(state);
    missionRound = createCercoMissionRound();
    matchId = newId();
    enterPlay();
  }
  function requestReset() {
    if (config.mode === "competitive" && !state.over) return;
    if (state.over) {
      resetNow();
      return;
    }
    const origin = state,
      id = matchId;
    cancelWork();
    renderBoard();
    renderMeta();
    restart.open({
      match: true,
      isCurrent: () => active && !host.hidden && state === origin && matchId === id,
      onConfirm: resetNow,
      onCancel: () => scheduleBot(),
      fallbackFocus: () => $("ce-reset"),
    });
    const dialog = document.getElementById("restart-cerco");
    dialog.querySelector("#restart-cerco-description").textContent =
      "As jogadas desta partida serão descartadas. A abertura, os mascotes e o time que começou serão mantidos. Confirme com o acordo das duas pessoas no duelo local.";
  }
  function newPreparation() {
    if (config.mode === "competitive" && !state.over) return;
    if (
      !state.over &&
      !globalThis.confirm?.(
        "Encerrar esta partida e preparar outra? No duelo local, os dois jogadores devem concordar.",
      )
    )
      return;
    cancelWork();
    restart.dismiss();
    clearSelection();
    preparationApproved = true;
    screen = "selection";
    persist();
    renderSelection({ customizing: true });
    $("ce-customize-toggle").focus();
  }
  // Inicia a análise necessária para apresentar uma dica.
  async function requestHint() {
    if (config.mode !== "training" || state.over || animation || thinking) return;
    hintTier++;
    if (hintTier === 1) {
      hint = `Observação: ${teamNames[state.player]} tem ${legalCercoMoves(state).length} movimentos legais; o outro time tem ${legalCercoMoves(state, 1 - state.player).length}. Uma peça presa não significa que o time inteiro perdeu.`;
      renderMeta();
      return;
    }
    if (hintTier === 2) {
      hint =
        "Explicação: a origem fecha para os dois times. Compare as saídas depois do seu movimento e as respostas do adversário; uma região maior não garante mais turnos.";
      renderMeta();
      return;
    }
    thinking = true;
    const origin = state,
      token = revision,
      id = matchId;
    renderMeta();
    try {
      const result = await search.search(origin, {
        difficulty: "strong",
        nodeBudget: 12000,
        seed: state.turn,
      });
      if (origin !== state || token !== revision || id !== matchId || !active || host.hidden)
        return;
      thinking = false;
      hint = result.move
        ? `Recomendação de busca limitada: ${coord(result.move.from, getCercoMap(state).cols)} → ${coord(result.move.to, getCercoMap(state).cols)}. Foram examinados ${result.nodes} nós, até profundidade ${result.depth}. Não é uma prova de vitória.`
        : "Não há movimento a recomendar.";
      renderMeta();
    } catch (error) {
      if (token !== revision || error.name === "AbortError") return;
      thinking = false;
      hint = "A análise não pôde ser concluída. As regras e a partida continuam disponíveis.";
      renderMeta();
    }
  }
  function renderTutorial() {
    const el = $("ce-example");
    if (!el) return;
    let example = createCerco();
    let text = "Selecione uma peça: Verde em L1C3 pode ir a L1C2, L1C4 ou L2C3.";
    let selectedExample = 2,
      legal = [];
    if (tutorialStep === 0)
      legal = legalCercoMoves(example)
        .filter((m) => m.from === 2)
        .map((m) => m.to);
    if (tutorialStep >= 1) {
      example = applyCercoMove(example, { from: 2, to: 7 }).state;
      text =
        "Após confirmar L1C3 → L2C3, somente L1C3 vira barreira. As seis peças continuam presentes.";
      selectedExample = -1;
    }
    if (tutorialStep === 2) {
      example = CERCO_ISOLATED_EXAMPLE.reduce(
        (position, move) => applyCercoMove(position, move).state,
        createCerco(),
      );
      text =
        "O Amarelo em L5C2 está preso, mas outras peças amarelas ainda podem se mover. Apenas o bloqueio de todo o time causa derrota.";
      legal = legalCercoMoves(example).map((m) => m.to);
    }
    el.innerHTML = `<p>Exemplo no mapa Clássico, separado da partida · etapa ${tutorialStep + 1} de 3.</p><div class="ce-example-grid" role="img" aria-label="${text}">${example.board.map((v, i) => `<span class="${v === "barrier" ? "ce-barrier" : ""}${legal.includes(i) ? "ce-legal" : ""}${selectedExample === i ? "ce-selected" : ""}">${v === 0 || v === 1 ? piece(v, config) : v === "barrier" ? '<span aria-hidden="true">—</span>' : ""}</span>`).join("")}</div><p role="status">${text}</p><button id="ce-example-next">${tutorialStep === 2 ? "Recomeçar exemplo" : "Próximo passo →"}</button>`;
    $("ce-example-next").onclick = () => {
      tutorialStep = (tutorialStep + 1) % 3;
      renderTutorial();
      $("ce-example-next").focus({ preventScroll: true });
    };
  }
  host.addEventListener("keydown", (e) => {
    if (
      host.hidden ||
      restart.isOpen ||
      e.target.closest("input,select,textarea,a,dialog,[contenteditable]")
    )
      return;
    if (e.key === "Escape" && selected >= 0) {
      e.preventDefault();
      cancelPreview();
    }
  });
  host.addEventListener("pointerdown", (e) => {
    if (
      selected >= 0 &&
      !animation &&
      !thinking &&
      !e.target.closest("#ce-board,#ce-undo,#ce-redo")
    ) {
      clearSelection();
      message = "";
      renderBoard();
      renderMeta();
    }
  });
  globalThis.addEventListener("pagehide", persist);
  return {
    activate() {
      cancelWork();
      restart.dismiss();
      clearSelection();
      preparationApproved = false;
      active = true;
      host.hidden = false;
      screen = "selection";
      renderSelection();
      persist();
      $("ce-selection-title").focus({ preventScroll: true });
    },
    hide() {
      cancelWork();
      restart.dismiss();
      middle?.destroy();
      middle = null;
      clearSelection();
      active = false;
      host.hidden = true;
      persist();
      leaveDaily();
    },
    restoreOnLoad() {
      return false;
    },
  };
}
