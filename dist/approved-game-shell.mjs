import { updateGameArt } from "./game-aiij.mjs";
import { gameDisplayNumber } from "./game-catalog.mjs";
import { arrangeVersusPlayers } from "./versus-player-layout.mjs";
import { arrangeActionSidebar } from "./action-sidebar.mjs";
import { VERSUS_GAMES } from "./versus/metadata.mjs";
import { LOGIC_GAMES } from "./logica/metadata.mjs";
import { GAME_GUIDANCE } from "./contextual-guidance.mjs";
import { GAME_INFO } from "./game-info-content.mjs";
import { resetCompactOriginalRules, simplifyGameActions } from "./v8-play-actions.mjs";
import { quickRuleDiagram } from "./quick-rule-diagrams.mjs";

// A composição visual reutiliza os nós dos controles: não duplica ações nem saves.
export const GAME_PRESENTATION = Object.freeze({
  ...Object.fromEntries(
    VERSUS_GAMES.map((game) => [game.id, { ...game, category: "Versus", prefix: "nv" }]),
  ),
  ...Object.fromEntries(
    LOGIC_GAMES.filter((game) => game.id !== "divisa").map((game) => [
      game.id,
      { ...game, category: "Raciocínio lógico", prefix: "lg" },
    ]),
  ),
  light: {
    name: "Reflexos",
    number: gameDisplayNumber("light"),
    category: "Intuição",
    headline: "Observe a luz.\nDescubra o caminho.",
    prefix: "",
  },
  cut: {
    name: "Corte certo",
    number: gameDisplayNumber("cut"),
    category: "Intuição",
    headline: "Observe as formas.\nEncontre a proporção.",
    prefix: "",
  },
  elo: {
    name: "Elo",
    number: gameDisplayNumber("elo"),
    category: "Raciocínio lógico",
    headline: "Encontre as ligações.\nComplete o circuito.",
    prefix: "c",
  },
  prumo: {
    name: "Prumo",
    number: gameDisplayNumber("prumo"),
    category: "Raciocínio lógico",
    headline: "Observe o apoio.\nDescubra o equilíbrio.",
    prefix: "c",
  },
  pacto: {
    name: "Pacto",
    number: gameDisplayNumber("pacto"),
    category: "Raciocínio lógico",
    headline: "Leia as pistas.\nDescubra as relações.",
    prefix: "c",
  },
  desvio: {
    name: "Desvio",
    number: gameDisplayNumber("desvio"),
    category: "Versus",
    headline: "Imagine os caminhos.\nPrepare sua jogada.",
    prefix: "c",
  },
  sintonia: {
    name: "Sintonia",
    number: gameDisplayNumber("sintonia"),
    category: "Raciocínio lógico",
    headline: "Um comando.\nMuitos caminhos.",
    prefix: "s",
  },
  repasse: {
    name: "Repasse",
    number: gameDisplayNumber("repasse"),
    category: "Raciocínio lógico",
    headline: "Observe a ordem.\nTransforme o caminho.",
    prefix: "r",
  },
  broto: {
    name: "Broto",
    number: gameDisplayNumber("broto"),
    category: "Versus",
    headline: "Prepare o terreno.\nEscolha quem floresce.",
    prefix: "b",
  },
  cerco: {
    name: "Cerco",
    number: gameDisplayNumber("cerco"),
    category: "Versus",
    headline: "Observe as saídas.\nFaça o próximo movimento.",
    prefix: "ce",
  },
});

export const QUICK_RULES = Object.freeze({
  light: [
    "Gire os espelhos para levar os raios aos alvos da mesma cor e símbolo.",
    "Raios de cores diferentes não podem se tocar. Paredes bloqueiam a luz.",
    "Dispare os raios e observe os caminhos. Consulte Como jogar para portais e fases especiais.",
  ],
  cut: [
    "Mova o corte para que a área roxa alcance a porcentagem pedida.",
    "Buracos e espaços vazios não contam.",
    "Confirme: a margem aceita é de 3 pontos percentuais.",
  ],
  pacto: [
    "Preencha a grade com os quatro símbolos. Não mude as pistas fixas.",
    "Cada linha e coluna deve ter dois de cada símbolo.",
    "Cada símbolo toca exatamente um igual pelos lados. Não valem trios nem diagonais.",
  ],
  sintonia: [
    "Use as setas: todos os animais tentam mover uma casa na mesma direção.",
    "Quem encontra bloqueio fica parado; os demais podem avançar.",
    "Todos precisam estar nos destinos ao fim do mesmo comando. Consulte Como jogar para mecanismos especiais.",
  ],
  repasse: [
    "Retire uma peça: seu valor inteiro segue uma vez por cada seta.",
    "O valor atravessa vazios e soma à primeira peça ou caixa encontrada.",
    "Esvazie a grade e alcance todas as metas exatamente.",
  ],
  desvio: [
    "Toque duas vezes numa casa disponível na linha ou coluna indicada.",
    "A seta horizontal envia o rival à mesma linha; a vertical, à mesma coluna. A casa deixa de estar disponível.",
    "Quem chegar à sua vez sem nenhuma opção perde.",
  ],
  broto: [
    "Toque duas vezes numa casa vazia para plantar. A semente estimula o primeiro broto de cada direção ortogonal.",
    "Um broto floresce ao receber estímulo horizontal e vertical. A flor vale um ponto para seu dono.",
    "São oito sementes por jogador em cada rodada. Após duas rodadas, vence quem somar mais flores.",
  ],
  cerco: [
    "Escolha uma das três peças e toque duas vezes num destino vizinho livre.",
    "A casa de origem vira barreira permanente. Não há saltos, capturas ou diagonais.",
    "Perde quem não conseguir mover nenhuma peça na sua vez.",
  ],
  foz: [
    "Toque no ponto para alternar setas dos canais e vazio; a foz 0 é fixa.",
    "Todos os caminhos precisam chegar à foz, sem formar ciclos.",
    "Os números indicam a quantidade de canais percorridos até a foz.",
  ],
  refugio: [
    "Toque na casa para alternar livre, barreira e vazia: um marco por refúgio.",
    "Cada barreira toca exatamente dois refúgios diferentes.",
    "Conte apenas contatos pelos lados, nunca diagonais.",
  ],
  renovo: [
    "Arraste ou toque nas pontas para ligar; toque na linha para apagar. Ligue cada botão a semente e folha.",
    "Forme um L com um trecho horizontal e outro vertical.",
    "Não cruze linhas nem passe por outras peças. Use todas uma única vez.",
  ],
  mosaico: [
    "Escolha a orientação, toque numa casa vazia e repita o toque para colocar o azulejo.",
    "Encontros completos com 3 ou 4 cantos iguais dão selo àquela cor; 2–2 não pontua.",
    "Ao preencher as 25 casas, vence quem tiver mais selos.",
  ],
  quinhao: [
    "Toque duas vezes no primeiro de três cestos vizinhos para oferecer. O rival escolhe um com dois toques; você fica com dois.",
    "Quem escolheu faz a próxima oferta.",
    "Cada trio de frutos diferentes vale 5; pares diferentes entre as sobras valem 2. Maior pontuação vence.",
  ],
  estalo: [
    "Escolha uma vagem da sua cor, ajuste a seta e toque de novo na vagem para abrir.",
    "A reação segue as setas até encontrar borda, vazio ou vagem aberta.",
    "Vence quem abrir todas as suas vagens. Se ambos completarem juntos, empata.",
  ],
  acorde: [
    "Toque duas vezes no sino: Verde recolhe na linha do carrinho; Âmbar, na coluna.",
    "O carrinho vai até o sino escolhido e define as opções do rival.",
    "Vence quem formar pares de três símbolos diferentes. Passe apenas se não houver sino; ao acabar, vence quem tiver pares de mais tipos.",
  ],
});

function setText(node, text) {
  if (node.textContent !== text) node.textContent = text;
}

function element(doc, tag, className, text = "") {
  const node = doc.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function move(node, destination) {
  if (node && node.parentElement !== destination) destination.append(node);
}

// A missão fica em primeiro plano; as instruções completas permanecem acessíveis.
export const GAME_PLAY_OBJECTIVES = Object.freeze({
  light: "Leve os raios aos alvos, sem cruzar luzes de cores diferentes.",
  cut: "Ajuste o corte até conseguir a proporção indicada.",
  pacto: "Forme duplas iguais e coloque dois de cada símbolo por linha e coluna.",
  sintonia: "Leve todos os animais aos seus destinos com os mesmos comandos.",
  repasse: "Retire as peças na ordem certa e alcance as metas das caixas.",
  foz: "Oriente os canais até a foz, respeitando as distâncias.",
  refugio: "Separe os refúgios: um marco por região e barreiras entre duas regiões.",
  renovo: "Ligue sementes, botões e folhas em trios, sem cruzar os caminhos.",
  desvio: "Deixe seu adversário sem casas disponíveis.",
  broto: "Faça suas flores brotarem e some mais pontos.",
  cerco: "Feche os caminhos do adversário sem prender suas próprias peças.",
  mosaico: "Gire os azulejos e forme mais encontros da sua cor.",
  quinhao: "Ofereça cestos e forme a colheita mais variada.",
  estalo: "Abra suas vagens antes do adversário, seguindo as setas.",
  acorde: "Colete pares de três símbolos diferentes.",
});

export function initApprovedGameShell(doc = document, win = window) {
  const main = doc.getElementById("main");
  if (!main || !win.MutationObserver) return () => {};
  const navigation = doc.getElementById("library-navigation");
  const header = doc.querySelector("body > header");
  const navigationHome = navigation?.parentElement;
  const navigationNext = navigation?.nextSibling;
  const catalogBack = doc.getElementById("category-back");
  const catalogBackHome = catalogBack?.parentElement;
  const catalogBackNext = catalogBack?.nextSibling;
  function restoreCatalogBack() {
    if (catalogBack && catalogBackHome && catalogBack.parentElement !== catalogBackHome)
      catalogBackHome.insertBefore(catalogBack, catalogBackNext);
  }

  const hero = element(doc, "section", "approved-game-hero");
  hero.id = "approved-game-hero";
  hero.hidden = true;
  const band = element(doc, "div", "approved-game-band");
  const number = element(doc, "span", "number");
  const category = element(doc, "h1", "approved-category");
  const line = element(doc, "span", "approved-band-line");
  line.setAttribute("aria-hidden", "true");
  const artwork = element(doc, "img", "approved-individual-art");
  artwork.setAttribute("alt", "");
  artwork.setAttribute("aria-hidden", "true");
  artwork.setAttribute("width", "120");
  artwork.setAttribute("height", "76");
  artwork.hidden = true;
  band.append(number, category, line, artwork);
  // O acesso ao jogo começa na identificação, sem chamada promocional acima.
  hero.append(band);
  main.insertBefore(
    hero,
    doc.querySelector(".library-heading-row") || doc.querySelector(".category-heading"),
  );

  // Não recolher novamente uma ajuda que o jogador decidiu abrir.
  const incorporatedGuidance = new WeakSet();
  const expandedIllustratedHelp = new WeakSet();
  let queued = false;
  const observer = new win.MutationObserver(() => {
    if (queued) return;
    queued = true;
    win.queueMicrotask(update);
  });
  const observe = () =>
    observer.observe(main, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["hidden"],
    });

  function update() {
    queued = false;
    observer.disconnect();
    try {
      const parameters = new URL(win.location.href).searchParams;
      const game = parameters.get("game");
      const presentation = Object.hasOwn(GAME_PRESENTATION, game) ? GAME_PRESENTATION[game] : null;
      const active = Boolean(presentation && parameters.get("screen") !== "achievements");
      hero.hidden = !active;
      doc.body.classList.toggle("approved-game-view", active);
      doc.body.classList.toggle(
        "approved-campaign-actions",
        active && presentation.category !== "Versus",
      );
      if (navigation && header && active && navigation.parentElement !== header) {
        header.insertBefore(navigation, doc.getElementById("about-open"));
      } else if (
        navigation &&
        !active &&
        navigationHome &&
        navigation.parentElement !== navigationHome
      ) {
        navigationHome.insertBefore(navigation, navigationNext);
      }
      if (!active) {
        resetCompactOriginalRules(doc);
        restoreCatalogBack();
        doc.body.classList.toggle("board-first", false);
        return;
      }
      updateGameArt(artwork, game);
      setText(number, gameDisplayNumber(game) ?? presentation.number);
      setText(category, `${presentation.category} · ${presentation.name}`);

      const surfaces = main.querySelectorAll(
        ".workspace > .experiment, .collection-workspace > .collection-surface",
      );
      const surface = [...surfaces].find((node) => !node.closest("[hidden]"));
      doc.body.classList.toggle("board-first", Boolean(surface));
      if (!surface) {
        resetCompactOriginalRules(doc);
        restoreCatalogBack();
        return;
      } // A seleção mantém seus próprios modos, mapas e importação.
      const workspace = surface.parentElement;
      const section = workspace.closest(".collection-lab, .lab");
      if (!section) return;
      const options = section.querySelector(":scope > .lab-heading");
      if (options && workspace.nextSibling !== options) {
        // O motor pode focar o título antes de atualizar a composição (por exemplo, na revanche).
        // Mover um nó remove o foco no navegador: restaure a mesma referência, sem rolagem.
        const focused = doc.activeElement;
        const restoreFocus = focused && options.contains(focused);
        section.insertBefore(options, workspace.nextSibling);
        if (restoreFocus) focused.focus({ preventScroll: true });
      }
      section.classList.add("approved-game-section");
      // As duas referências conservam a composição original.
      const hasTableRefresh = game !== "light" && game !== "cut";
      section.classList.toggle("table-shell-refresh", hasTableRefresh);
      workspace.classList.add("approved-workspace");
      surface.classList.add("approved-play-surface");
      const prefix = presentation.prefix;
      const control = (name) => section.querySelector(`#${prefix ? `${prefix}-` : ""}${name}`);

      // O desenho CSS substitui a seta legada. Um nome explícito evita
      // que leitores de tela somem o rótulo do pseudo-elemento ao texto original.
      if (presentation.category !== "Versus" && prefix !== "lg") {
        control("reset")?.setAttribute("aria-label", "Reiniciar");
      }

      let heading = section.querySelector(".approved-game-heading");
      if (!heading) {
        heading = element(doc, "div", "approved-game-heading");
        const titleGroup = element(doc, "div", "approved-title-group");
        titleGroup.append(
          element(doc, "h2", "approved-game-title"),
          element(doc, "p", "approved-game-position"),
        );
        heading.append(titleGroup, element(doc, "div", "approved-heading-actions"));
        section.insertBefore(heading, workspace);
      }
      section.dataset.v7Game = game;
      section.dataset.v7Kind = presentation.category === "Versus" ? "duel" : "campaign";
      if (catalogBack && catalogBack.parentElement !== heading) {
        catalogBack.setAttribute("aria-label", "Voltar ao catálogo");
        catalogBack.setAttribute("title", "Voltar ao catálogo");
        heading.prepend(catalogBack);
      }
      const objectiveText =
        GAME_PLAY_OBJECTIVES[game] || GAME_INFO[game]?.summary || GAME_GUIDANCE[game];
      if (objectiveText) {
        let objective = section.querySelector(".table-shell-objective");
        if (!objective) {
          objective = element(doc, "p", "table-shell-objective");
          section.insertBefore(objective, workspace);
        }
        setText(objective, objectiveText);
      }
      let panel = workspace.querySelector(".approved-action-panel");
      if (!panel) {
        panel = element(doc, "aside", "approved-action-panel");
        panel.setAttribute("aria-label", "Instruções e ações do jogo");
        panel.append(element(doc, "p", "approved-action-kicker", "PARA EXPERIMENTAR"));
        panel.append(element(doc, "h3", "approved-action-title"));
        panel.append(element(doc, "p", "instructions"));
        const actions = element(doc, "div", "approved-real-actions");
        actions.append(element(doc, "div", "approved-primary-action"));
        actions.append(element(doc, "div", "approved-history-actions"));
        actions.append(element(doc, "div", "approved-secondary-actions"));
        panel.append(actions);
        workspace.insertBefore(panel, surface.nextSibling);
      }

      const selectedLevel = game === "light" || game === "cut" ? control("level") : null;
      const levelName =
        selectedLevel && !selectedLevel.disabled
          ? selectedLevel.options[selectedLevel.selectedIndex]?.textContent?.replace(
              /^\d+\.\s*/,
              "",
            )
          : section
              .querySelector(".s-level-name, .r-level-name, .o-level-name, .logic-level-name")
              ?.childNodes[0]?.textContent?.trim();
      const stage = control("stage-label");
      // As campanhas fornecem o nome por ID; modos livres mantêm seu contexto.
      const title = stage?.dataset?.campaignLevelName || levelName || presentation.name;
      const contextTitle =
        control("rules-context-title") ||
        (prefix === "" ? doc.getElementById("original-rules-context-title") : null);
      const contextText =
        control("rules-context-text") ||
        (prefix === "" ? doc.getElementById("original-rules-context-text") : null);
      setText(heading.querySelector(".approved-game-title"), presentation.name);
      setText(
        heading.querySelector(".approved-game-position"),
        (stage?.textContent ? title + " · " + stage.textContent : null) ||
          (presentation.category === "Versus"
            ? "Partida local · confira o turno e as regras"
            : "Explore no seu ritmo"),
      );
      setText(
        panel.querySelector(".approved-action-title"),
        contextTitle?.textContent || "Uma descoberta por vez.",
      );
      setText(
        panel.querySelector(".instructions"),
        contextText?.textContent || GAME_GUIDANCE[game],
      );
      if (stage) stage.classList.add("approved-stage-metadata");

      // Reaproveitar os elementos mantém disabled, hidden, foco e eventos originais.
      const versus = presentation.category === "Versus";
      surface.classList.toggle("approved-versus-surface", versus);
      // Versus precisa da confirmação ao lado do tabuleiro, inclusive no celular.
      if (!versus) move(control("confirm"), panel.querySelector(".approved-primary-action"));
      for (const name of ["undo", "redo"]) {
        const button = control(name);
        if (!button?.closest(".v8-more-body"))
          move(button, panel.querySelector(".approved-history-actions"));
      }
      const secondary = panel.querySelector(".approved-secondary-actions");
      // Reiniciar tem dois nomes históricos; ambos preservam o mesmo elemento e handler.
      if (!versus) {
        for (const [name, label] of [
          ["undo", "Desfazer"],
          ["redo", "Refazer"],
        ]) {
          control(name)?.setAttribute("aria-label", label);
        }
        const restart = control("restart") || control("reset");
        if (restart) {
          let restartSlot = panel.querySelector(".approved-restart-action");
          if (!restartSlot) {
            restartSlot = element(doc, "div", "approved-restart-action");
            secondary.insertBefore(restartSlot, secondary.firstChild || null);
          }
          restart.setAttribute("aria-label", "Reiniciar");
          move(restart, restartSlot);
        }
      }
      for (const group of [
        ...surface.querySelectorAll(":scope > .level-actions, :scope > .board-check-controls"),
      ]) {
        if (versus && group.querySelector(`#${prefix}-confirm`)) continue;
        move(group, secondary);
      }
      const advancedToggle =
        prefix === "" ? doc.getElementById("toggle-controls") : control("advanced-toggle");
      if (!advancedToggle?.closest(".v8-more-body")) move(advancedToggle, secondary);
      const stageTools = surface.querySelector(".stage-tools");
      move(stageTools, heading.querySelector(".approved-heading-actions"));
      // Ajuda já foi incorporada no painel; o disclosure continua disponível e recolhido.
      const guidance = surface.querySelector(".contextual-guidance");
      if (guidance) {
        if (!incorporatedGuidance.has(guidance)) {
          guidance.open = false;
          incorporatedGuidance.add(guidance);
        }
        move(guidance, secondary);
      }
      arrangeActionSidebar({ doc, section, panel, control, game, versus });
      // A ajuda completa usa o desenho animado e todos os detalhes existentes.
      // Uma nova partida abre a lista completa apenas uma vez; escolhas manuais
      // posteriores não são desfeitas pelo observador de alterações do tabuleiro.
      for (const detail of section.querySelectorAll(".rp-details")) {
        if (!expandedIllustratedHelp.has(detail)) {
          detail.open = true;
          expandedIllustratedHelp.add(detail);
        }
      }
      // O bloco rápido vem depois do Como jogar, inclusive quando a ajuda está
      // recolhida. Não movemos o sidebar nativo: seus eventos usam o workspace.
      let quick = section.querySelector(".quick-rules-v2");
      if (!quick) {
        quick = element(doc, "section", "quick-rules-v2");
        quick.append(element(doc, "h3", "", "Regras rápidas"), element(doc, "ol", ""));
        const standaloneHelp = section.querySelector(".logic-rules, .nv-rules");
        const nativeHelp = workspace.querySelector(".rules-sidebar");
        if (standaloneHelp?.parentElement === section)
          section.insertBefore(quick, standaloneHelp.nextSibling);
        else workspace.insertBefore(quick, nativeHelp?.nextSibling || null);
      }
      // Cabeçalho informativo: as três regras permanecem visíveis em todas as partidas.
      const quickHeading = quick.querySelector("h3");
      const quickHeadingId = "quick-rules-heading-" + game;
      if (quickHeading.id !== quickHeadingId) {
        quickHeading.id = quickHeadingId;
        quick.setAttribute("aria-labelledby", quickHeadingId);
      }
      const rules = QUICK_RULES[game] || GAME_INFO[game]?.rules || [];
      const list = quick.querySelector("ol");
      if (list.getAttribute("data-game") !== game) {
        list.textContent = "";
        for (const [index, rule] of rules.entries()) {
          const item = element(doc, "li", "quick-rule-item");
          const art = quickRuleDiagram(game, index);
          if (art) {
            const picture = element(doc, "span", "quick-rule-art");
            picture.innerHTML = art;
            item.append(picture);
          }
          item.append(element(doc, "span", "quick-rule-copy", rule));
          list.append(item);
        }
        list.setAttribute("data-game", game);
      }

      if (versus) arrangeVersusPlayers(surface, win.innerWidth);
      // O mesmo botão nativo fica acima da lateral em todas as campanhas.
      // Movê-lo (sem clonar) preserva o retorno, os handlers e o progresso.
      if (!versus) {
        const levelsButton =
          prefix === "" ? control("back-selection") : control(prefix === "lg" ? "levels" : "back");
        if (levelsButton) {
          levelsButton.classList.add("campaign-levels-return");
          levelsButton.setAttribute("type", "button");
          levelsButton.setAttribute("aria-label", "Voltar à seleção de níveis");
          setText(levelsButton, "Níveis");
          move(levelsButton, heading.querySelector(".approved-heading-actions"));
        }
      }
      simplifyGameActions({ doc, section, panel, control, game, versus });
    } finally {
      observe();
    }
  }
  update();
  win.addEventListener("resize", update);
  win.addEventListener("popstate", update);
  win.addEventListener("pulso-skin-change", update);
  return () => {
    observer.disconnect();
    win.removeEventListener("resize", update);
    win.removeEventListener("popstate", update);
    win.removeEventListener("pulso-skin-change", update);
  };
}

if (typeof document !== "undefined" && typeof window !== "undefined") initApprovedGameShell();
