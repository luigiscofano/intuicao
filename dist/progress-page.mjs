import { readDailyProgress } from "./daily-archive.mjs";
import { readCampaignProgress } from "./achievements.mjs";
import { DIFFICULTY_PALETTE } from "./difficulty-palette.mjs";

const STATE_LABELS = Object.freeze([
  ["independent", "Sem auxílio na conclusão registrada"],
  ["assisted", "Com auxílio registrado"],
  ["recorded", "Conclusão sem detalhe de auxílio"],
  ["available", "A concluir"],
]);
const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (part) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[part],
  );
function plural(amount, singular, multiple) {
  return amount === 1 ? singular : multiple;
}
function percentage(completed, total) {
  return total ? Math.floor((100 * completed) / total) : 0;
}
function bar(item, label) {
  const total = item.total || 1;
  const fill = STATE_LABELS.slice(0, 3)
    .map(
      ([state]) =>
        '<span aria-hidden="true" data-progress-state="' +
        state +
        '" style="--fill:' +
        (item[state] / total) * 100 +
        '%"></span>',
    )
    .join("");
  return (
    '<div class="journey-bar" role="progressbar" aria-label="' +
    escape(label) +
    '" aria-valuemin="0" aria-valuemax="' +
    item.total +
    '" aria-valuenow="' +
    item.completed +
    '">' +
    fill +
    "</div>"
  );
}
function tierRow(band) {
  const color = DIFFICULTY_PALETTE.find((item) => item.name === band.name)?.color || "#7B817A";
  const cells = band.states
    .map((state) => '<span data-progress-state="' + state + '"></span>')
    .join("");
  const details = STATE_LABELS.filter(([state]) => band[state] > 0)
    .map(([state, label]) => band[state] + " " + label.toLowerCase())
    .join(", ");
  return (
    '<li class="journey-tier"><div class="journey-tier-label"><span class="journey-tier-marker" style="--tier:' +
    color +
    '"></span><span>' +
    escape(band.name) +
    "</span><strong>" +
    band.completed +
    "/" +
    band.total +
    '</strong></div><div class="journey-tiles" role="img" aria-label="' +
    escape(
      band.name + ": " + band.completed + " de " + band.total + " fases concluídas. " + details,
    ) +
    '" style="--tile-count:' +
    Math.max(1, band.total) +
    '">' +
    cells +
    "</div></li>"
  );
}
function gameURL(id, win) {
  // Preserva apenas o contexto de instalação, sem transportar filtros ou uma fase de outro jogo.
  const url = new URL(win.location.href);
  const app = url.searchParams.get("app") === "1";
  url.search = "";
  url.hash = "";
  if (app) url.searchParams.set("app", "1");
  url.searchParams.set("game", id);
  return escape(url.search);
}
function gameCard(game, win, expanded) {
  const open = expanded.has(game.id);
  return (
    '<article class="journey-game" data-journey-game="' +
    game.id +
    '"><button type="button" class="journey-game-toggle" data-journey-toggle="' +
    game.id +
    '" aria-expanded="' +
    open +
    '" aria-controls="journey-detail-' +
    game.id +
    '"><img aria-hidden="true" alt="" width="46" height="46" src="platform-assets/game-emblems-v7/' +
    game.id +
    '.svg" class="journey-game-icon"><span class="journey-game-info"><strong>' +
    escape(
      game.name
        .toLocaleLowerCase("pt-BR")
        .replace(/^./, (first) => first.toLocaleUpperCase("pt-BR")),
    ) +
    '</strong><span class="journey-count">' +
    game.completed +
    " de " +
    game.total +
    " fases</span>" +
    bar(game, game.name + ": fases concluídas") +
    '</span><span class="journey-game-percent">' +
    percentage(game.completed, game.total) +
    '%<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m7 10 5 5 5-5"/></svg></span></button><div class="journey-game-detail" id="journey-detail-' +
    game.id +
    '"' +
    (open ? "" : " hidden") +
    '><ul class="journey-tier-list">' +
    game.bands.map(tierRow).join("") +
    '</ul><a class="journey-levels-link" href="' +
    gameURL(game.id, win) +
    '">Ver níveis <span aria-hidden="true">→</span></a></div></article>'
  );
}
export function createProgressPage(main, win = main?.ownerDocument?.defaultView) {
  const doc = main.ownerDocument;
  const page = doc.createElement("section");
  page.id = "progress-page";
  page.className = "journey-page";
  page.hidden = true;
  page.setAttribute("aria-labelledby", "progress-page-title");
  page.innerHTML =
    '<div class="journey-heading"><p class="journey-eyebrow">SEU CAMINHO</p><h2 id="progress-page-title" tabindex="-1">Progresso</h2><p class="journey-intro">Cada fase concluída é uma nova descoberta.</p></div><div data-journey-summary></div><div class="journey-campaign-heading"><h3>Suas campanhas</h3><span>8 jogos</span></div><div data-journey-games></div><aside class="journey-note"><strong>Jogue por curiosidade.</strong><p>Os duelos não têm níveis. Partidas livres ou desafios fora do catálogo não entram no progresso da campanha. Seus registros ficam neste navegador; você pode protegê-los em Ajustes.</p></aside>';
  main.append(page);
  const expanded = new Set();
  let prior = "";
  function render() {
    const data = readCampaignProgress();
    const daily = readDailyProgress();
    const signature = JSON.stringify({ data, daily });
    if (signature === prior) return;
    prior = signature;
    const share = percentage(data.completed, data.total);
    const legend = STATE_LABELS.slice(0, 3)
      .map(
        ([state, label]) =>
          '<li><span data-progress-state="' +
          state +
          '" aria-hidden="true"></span><strong>' +
          data[state] +
          "</strong> " +
          escape(label) +
          "</li>",
      )
      .join("");
    page.querySelector("[data-journey-summary]").innerHTML =
      '<section class="journey-overview" aria-label="Visão geral"><div class="journey-overview-main"><div><p class="journey-eyebrow">VISÃO GERAL</p><p class="journey-number">' +
      data.completed +
      "<span> / " +
      data.total +
      '</span></p><p class="journey-caption">fases concluídas</p>' +
      bar(data, "Campanhas concluídas") +
      '</div><div class="journey-ring" aria-hidden="true" style="--progress:' +
      share +
      '%"><span>' +
      share +
      '<small>%</small></span></div></div><div class="journey-metrics"><p><strong>' +
      data.explored +
      " / " +
      data.games.length +
      "</strong> jogos explorados</p><p><strong>" +
      data.finished +
      "</strong> " +
      plural(data.finished, "campanha completa", "campanhas completas") +
      '</p></div></section><ul class="journey-legend" aria-label="Detalhes das conclusões">' +
      legend +
      '</ul><p class="journey-detail-note">O histórico disponível varia entre os jogos. “Sem detalhe” significa que há conclusão salva, mas não prova ausência de dicas.</p>' +
      (data.warnings.length
        ? '<p class="journey-warning" role="status">Alguns registros locais não puderam ser lidos; foram preservados.</p>'
        : "");
    page
      .querySelector("[data-journey-summary]")
      .insertAdjacentHTML(
        "beforeend",
        '<div class="journey-daily" aria-label="Progresso de desafios diários"><div><strong>Desafios diários</strong><p>Contagem separada da campanha · ' +
          daily.games +
          " de 15 jogos</p></div><b>" +
          daily.total +
          " <small>concluídos</small></b></div>",
      );
    page.querySelector("[data-journey-games]").innerHTML = data.games
      .map((game) => gameCard(game, win, expanded))
      .join("");
  }
  page.addEventListener("click", (event) => {
    const button = event.target.closest("[data-journey-toggle]");
    if (!button) return;
    const id = button.dataset.journeyToggle;
    const open = button.getAttribute("aria-expanded") !== "true";
    if (open) expanded.add(id);
    else expanded.delete(id);
    button.setAttribute("aria-expanded", String(open));
    doc.getElementById(button.getAttribute("aria-controls")).hidden = !open;
  });
  win.addEventListener("storage", () => {
    if (!page.hidden) render();
  });
  // A volta de uma fase relê os saves existentes; nenhuma ação nesta página os modifica.
  return {
    setActive(active) {
      page.hidden = !active;
      if (active) render();
    },
  };
}
