// Organiza os próprios nós do jogo; não clona estado, eventos, atalhos ou respostas.
const safeMove = (node, to) => {
  if (node && node.parentElement !== to) {
    const active = node.ownerDocument?.activeElement;
    const focused = active && node.contains(active);
    to.append(node);
    if (focused) {
      const extra = to.closest("details");
      if (extra && !extra.open) extra.open = true;
      active.focus({ preventScroll: true });
    }
  }
};
function ensure(doc, parent, tag, className, before = null) {
  let node = parent.querySelector(":scope > ." + className);
  if (!node) {
    node = doc.createElement(tag);
    node.className = className;
    parent.insertBefore(node, before);
  }
  return node;
}
const entryRules = new WeakMap();
export function resetCompactOriginalRules(doc) {
  const panel = doc.getElementById("original-rules-panel");
  if (panel) entryRules.delete(panel);
}
export function simplifyGameActions({ doc, section, panel, control, game, versus }) {
  const actions = panel.querySelector(".approved-real-actions");
  if (!actions) return;
  section.classList.add("v8-compact-play");
  const secondary = actions.querySelector(":scope > .approved-secondary-actions");
  const help = actions.querySelector(":scope > .sidebar-help");
  const hintSlot = ensure(doc, actions, "div", "v8-hint-slot", secondary);
  const details = ensure(doc, actions, "details", "v8-more", help);
  if (!details.querySelector("summary")) {
    const summary = doc.createElement("summary");
    summary.textContent = "Mais opções";
    details.append(summary);
  }
  const more = ensure(doc, details, "div", "v8-more-body");
  // Recolher a ajuda completa só ao entrar; o botão nativo mantém a reabertura.
  // Instruções contextuais sobre nova mecânica permanecem no tabuleiro.
  const rules =
    game === "light" || game === "cut"
      ? doc.getElementById("original-rules-panel")
      : control("rules-panel");
  const rulesKey = game + ":" + (control("stage-label")?.textContent || "");
  if (rules && entryRules.get(rules) !== rulesKey) {
    entryRules.set(rules, rulesKey);
    rules.open = false;
    const region = doc.getElementById(
      rules.querySelector("summary")?.getAttribute("aria-controls"),
    );
    if (region) region.hidden = true;
  }
  // A passagem de fase agora é oferecida pelo próprio motor só após a vitória.
  // A seta nativa permanece exclusivamente como ponte interna, sem foco ou layout.
  control("next")?.classList.remove("v8-duplicate-next");
  // O ícone informativo continua sendo o próprio controle nativo, sem título duplicado.
  const info = section.querySelector(".lab-heading .game-info-trigger");
  const heading = section.querySelector(".approved-heading-actions");
  if (info && heading) safeMove(info, heading);
  // Dicas reais aparecem junto a Desfazer. Gabarito continua com o nome próprio.
  const hint = control("hint");
  if (hint && !versus && !hint.closest(".v8-more-body")) safeMove(hint, hintSlot);
  if (hint && !versus) {
    hint.setAttribute("data-sidebar-action", "hint");
    hint.setAttribute("aria-label", "Dica");
  }
  // Refazer é menos frequente, mas os atalhos e disabled originais permanecem.
  safeMove(control("redo"), more);
  safeMove(control("answer"), more);
  // O toggle não é o painel; as opções avançadas ainda são o editor nativo.
  const advanced =
    game === "light" || game === "cut"
      ? doc.getElementById("toggle-controls")
      : control("advanced-toggle");
  safeMove(advanced, more);
  // O invólucro conserva hidden e fallback do compartilhamento (não copiar progresso).
  if (game === "light") safeMove(section.querySelector("#light-phase-share"), more);
  // Modos não são opções de um lance. Preserve o grupo inteiro, inclusive seus botões.
  const mode = section.querySelector(".lab-heading .modes");
  if (mode && !mode.closest("[hidden]")) safeMove(mode, more);
  // Desvio confirma no próprio tabuleiro, como os demais duelos ativos.
  // Revisão e análise são pós-lance; não movemos vitória, próximo nível ou ajuda de treino.
  // O controle de análise permanece ao lado do resultado que o habilita.
  const available = (n) =>
    !n.hidden &&
    (n.tagName !== "DIV" ||
      [...n.querySelectorAll("button,input,select,a")].some(
        (el) => !el.hidden && !el.parentElement?.closest("[hidden]:not(.v8-more)"),
      ));
  details.hidden = ![...more.children].some(available);
  hintSlot.hidden = ![...hintSlot.querySelectorAll("button")].some((node) => !node.hidden);
  const history = actions.querySelector(":scope > .approved-history-actions");
  const restart = actions.querySelector(":scope > .approved-restart-action");
  if (history)
    history.classList.toggle(
      "v8-slot-empty",
      ![...history.querySelectorAll("button")].some((node) => !node.hidden),
    );
  if (restart)
    restart.classList.toggle(
      "v8-slot-empty",
      ![...restart.querySelectorAll("button")].some((node) => !node.hidden),
    );
  // A ordem visual coincide com Tab: confirmar, desfazer, dica, reiniciar, ferramentas e ajuda.
  const ordered = [history, hintSlot, restart, secondary, details, help].filter(Boolean);
  // Não repetir mutações quando a ordem já está estável. Preservar foco ao mover.
  for (let i = ordered.length - 2; i >= 0; i--)
    if (ordered[i].nextSibling !== ordered[i + 1]) {
      const active = doc.activeElement,
        focused = active && ordered[i].contains(active);
      actions.insertBefore(ordered[i], ordered[i + 1]);
      if (focused) active.focus({ preventScroll: true });
    }
  const count = [history, hintSlot, restart].filter(
    (node) => node && !node.hidden && !node.classList.contains("v8-slot-empty"),
  ).length;
  actions.style?.setProperty("--v8-core-count", String(Math.max(1, count)));
  // Os controles de tabuleiro permanecem onde o motor os colocou.
}
