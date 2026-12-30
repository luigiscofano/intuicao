import {
  DAILY_CAMPAIGNS,
  DAILY_DUELS,
  civilDay,
  firstDailyDay,
  availableDailyDay,
  dailyRecord,
  dateLabel,
  monthDays,
} from "./daily-archive.mjs";

const names = Object.freeze({
  light: "Reflexos",
  cut: "Corte certo",
  pacto: "Pacto",
  sintonia: "Sintonia",
  repasse: "Repasse",
  foz: "Foz",
  refugio: "Refúgio",
  renovo: "Renovo",
  desvio: "Desvio",
  broto: "Broto",
  cerco: "Cerco",
  mosaico: "Mosaico",
  quinhao: "Quinhão",
  estalo: "Estalo",
  acorde: "Acorde",
});
const CALENDAR_ICON =
  '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5.5" width="17" height="15" rx="3"/><path d="M8 3v5M16 3v5M4 11h16M8 15h1m6 0h1M8 18h1m6 0h1"/></svg>';

function button(doc, text, className = "") {
  const b = doc.createElement("button");
  b.type = "button";
  b.className = className;
  b.textContent = text;
  return b;
}
// A escolha reaproveita o botão do desafio existente. A data pertence somente
// a esta ativação; nunca é usada como filtro global nem muda o relógio do aparelho.
function playDay(game, day, control, root) {
  if (!availableDailyDay(game, day)) return;
  if (DAILY_DUELS.includes(game)) {
    root.dispatchEvent(
      new CustomEvent("intuicao:daily-duel", { bubbles: true, detail: { game, day } }),
    );
  } else {
    control.dataset.archiveDay = day;
    try {
      control.click();
    } finally {
      delete control.dataset.archiveDay;
    }
  }
}

function openCalendar(root, game, control, trigger) {
  const doc = root.ownerDocument,
    today = civilDay(game);
  let [year, month] = today.split("-").map(Number);
  month--;
  let selected = today;
  const existing = doc.getElementById("daily-archive-dialog");
  if (existing) existing.remove();
  const dialog = doc.createElement("dialog");
  dialog.id = "daily-archive-dialog";
  dialog.className = "daily-archive-dialog";
  dialog.setAttribute("aria-labelledby", "daily-archive-title");
  dialog.innerHTML =
    '<div class="daily-archive-top"><div><p class="daily-archive-eyebrow">INTUIÇÃO · DESAFIOS DIÁRIOS</p><h2 id="daily-archive-title"></h2></div><button type="button" class="daily-archive-close" aria-label="Fechar calendário">×</button></div><div class="daily-archive-nav"><button type="button" data-month-step="-1" aria-label="Mês anterior">‹</button><h3 aria-live="polite"></h3><button type="button" data-month-step="1" aria-label="Próximo mês">›</button></div><div class="daily-archive-weekdays" aria-hidden="true"><span>D</span><span>S</span><span>T</span><span>Q</span><span>Q</span><span>S</span><span>S</span></div><div class="daily-archive-days" role="group" aria-label="Datas de desafios"></div><div class="daily-archive-legend"><span><i class="daily-dot today"></i>Hoje</span><span><i class="daily-dot done">✓</i>Concluído</span><span><i class="daily-dot pending"></i>Disponível</span></div><div class="daily-archive-choice"><p role="status"></p><button type="button" class="primary" data-archive-play>Jogar desafio</button></div><p class="daily-archive-note"></p>';
  doc.body.append(dialog);
  dialog.querySelector("h2").textContent = names[game];
  const grid = dialog.querySelector(".daily-archive-days");
  const footer = dialog.querySelector(".daily-archive-choice");
  const play = footer.querySelector("[data-archive-play]");
  const prev = dialog.querySelector('[data-month-step="-1"]');
  const next = dialog.querySelector('[data-month-step="1"]');
  const close = dialog.querySelector(".daily-archive-close");
  let launched = false;
  function updateChoice() {
    const state = dailyRecord(game, selected),
      done = Boolean(state?.completedAt);
    const status = done ? "Concluído" : state?.session ? "Partida em andamento" : "Disponível";
    footer.querySelector("p").textContent = dateLabel(selected) + " · " + status;
    play.textContent = done
      ? "Jogar novamente"
      : state?.session
        ? "Retomar partida"
        : "Jogar desafio";
    play.disabled = !availableDailyDay(game, selected);
    for (const d of grid.querySelectorAll("button[data-day]"))
      d.setAttribute("aria-pressed", String(d.dataset.day === selected));
  }
  function render() {
    const { title, offset, days } = monthDays(year, month);
    dialog.querySelector("h3").textContent = title;
    const visible = days.filter((day) => availableDailyDay(game, day));
    if (!visible.includes(selected)) selected = visible.at(-1) ?? "";
    grid.replaceChildren();
    for (let i = 0; i < offset; i++) {
      const spacer = doc.createElement("span");
      spacer.setAttribute("aria-hidden", "true");
      grid.append(spacer);
    }
    for (const day of days) {
      const b = button(doc, String(Number(day.slice(-2))), "daily-archive-day");
      b.dataset.day = day;
      const done = Boolean(dailyRecord(game, day)?.completedAt);
      b.disabled = !availableDailyDay(game, day);
      if (day === today) b.setAttribute("aria-current", "date");
      if (done && !b.disabled) {
        b.classList.add("is-done");
        const mark = doc.createElement("span");
        mark.className = "daily-day-check";
        mark.textContent = "✓";
        mark.setAttribute("aria-hidden", "true");
        b.append(mark);
      }
      b.setAttribute(
        "aria-label",
        dateLabel(day) +
          (day === today ? ", hoje" : "") +
          (b.disabled ? ", indisponível" : done ? ", concluído" : ", disponível"),
      );
      b.onclick = () => {
        selected = day;
        updateChoice();
      };
      grid.append(b);
    }
    prev.disabled = days[0].slice(0, 7) <= firstDailyDay(game).slice(0, 7);
    next.disabled = days[0].slice(0, 7) >= today.slice(0, 7);
    dialog.querySelector(".daily-archive-note").textContent = DAILY_DUELS.includes(game)
      ? "Mapa fixo para cada data, em duelo local. Histórico desde " +
        dateLabel(firstDailyDay(game)) +
        ". As partidas diárias ficam separadas das partidas comuns."
      : "Cada data tem uma tentativa própria e não altera a campanha. Conclusões antigas sem data continuam na campanha.";
    updateChoice();
  }
  function step(delta) {
    const d = new Date(Date.UTC(year, month + delta, 1, 12));
    year = d.getUTCFullYear();
    month = d.getUTCMonth();
    render();
  }
  prev.onclick = () => step(-1);
  next.onclick = () => step(1);
  close.onclick = () => dialog.close();
  play.onclick = () => {
    if (!availableDailyDay(game, selected)) return;
    launched = true;
    dialog.close();
    playDay(game, selected, control, root);
  };
  dialog.addEventListener(
    "close",
    () => {
      dialog.remove();
      if (!launched && trigger.isConnected) trigger.focus({ preventScroll: true });
    },
    { once: true },
  );
  render();
  dialog.showModal();
  (grid.querySelector('[aria-pressed="true"]') ?? close).focus();
}

// Os botões aparecem junto ao diário de cada jogo, nunca dentro do tabuleiro.
export function presentDailyCalendar(root, game, modes) {
  const campaign = DAILY_CAMPAIGNS.includes(game),
    duel = DAILY_DUELS.includes(game);
  if ((!campaign && !duel) || !modes) return;
  const doc = root.ownerDocument;
  let card = modes.querySelector('[data-selection-mode="daily"]');
  if (duel && !card) {
    card = doc.createElement("section");
    card.className = "selection-mode selection-mode-daily";
    card.dataset.selectionMode = "daily";
    card.dataset.archiveDuel = "true";
    const h = doc.createElement("h3");
    h.className = "selection-section-title";
    h.textContent = "Desafio diário";
    const p = doc.createElement("p");
    p.className = "selection-section-description";
    p.textContent = "Um mapa por dia, para duas pessoas neste aparelho.";
    const start = button(doc, "Jogar desafio diário", "selection-mode-button");
    start.dataset.dailyDuelStart = "true";
    start.onclick = () => playDay(game, civilDay(game), start, root);
    card.append(h, p, start);
    modes.prepend(card);
  }
  if (!card) return;
  modes.hidden = false;
  const control = card.querySelector(".selection-mode-button");
  if (!control) return;
  let actions = card.querySelector(".daily-archive-actions");
  if (!actions) {
    actions = doc.createElement("div");
    actions.className = "daily-archive-actions";
    card.append(actions);
  }
  // presentSelection pode recolocar a ação nativa na raiz da ficha.
  if (control.parentElement !== actions) actions.prepend(control);
  if (!actions.querySelector(".daily-archive-trigger")) {
    const trigger = button(doc, "", "daily-archive-trigger");
    trigger.innerHTML = CALENDAR_ICON;
    trigger.setAttribute("aria-label", "Calendário de desafios diários de " + names[game]);
    trigger.title = "Calendário de desafios diários";
    trigger.onclick = () => openCalendar(root, game, control, trigger);
    actions.append(trigger);
  }
}
