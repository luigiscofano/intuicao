import { GAME_INFO } from "./game-info-content.mjs";
import { initAchievementsPanel } from "./achievements-panel.mjs";
import { readLibraryPreferences, saveLibraryPreferences, recordRecentGame, filterLibraryGames, LIBRARY_PREFERENCES_KEY } from './library-preferences.mjs';
import { retiredGameFromLocation, retiredGameCategory } from "./retired-games.mjs";
import { VERSUS_GAME_IDS } from "./versus/metadata.mjs";
import { readAchievements } from "./achievements.mjs";
import { initMissionNotifications } from "./achievements/notifications.mjs";

// A navegação controla somente a tela. Cada jogo continua responsável pelo save.
export const CATEGORY_GAMES = Object.freeze({
  intuicao: ["light", "cut"],
  logica: [
    "elo",
    "prumo",
    "pacto",
    "sintonia",
    "repasse",
    "pulso",
    "foz",
    "refugio",
    "mirante",
    "renovo",
  ],
  versus: ["desvio", "broto", "cerco", ...VERSUS_GAME_IDS],
});

const CARD_SELECTOR =
  "[data-game],[data-collection],[data-sintonia],[data-repasse],[data-orbita],[data-broto],[data-cerco],[data-logic],[data-versus]";
const CATEGORY_NAMES = {
  intuicao: "Visuais e espaciais",
  logica: "Lógica",
  versus: "Duelos",
};
const cardGame = (card) =>
  card.dataset.game ||
  card.dataset.collection ||
  card.dataset.sintonia ||
  card.dataset.repasse ||
  card.dataset.orbita ||
  card.dataset.broto ||
  card.dataset.cerco ||
  card.dataset.logic ||
  card.dataset.versus;

export function initCategoryNavigation({ hideGames, refreshLightFeature, restoreLightPhase }) {
  initMissionNotifications();
  const navigation = document.querySelector("#main > .games");
  const categories = document.getElementById("categories");
  const back = document.getElementById("category-back");
  const title = document.getElementById("category-title");
  const achievements = document.getElementById("achievements");
  const achievementPanel = initAchievementsPanel(document, window);
  // Permite montar os jogos isoladamente, inclusive nos testes legados.
  if (!navigation || !categories || !back || !title || !achievements)
    return;

  const originalLibraryNodes = [...navigation.children];
  const cards = [...navigation.querySelectorAll(CARD_SELECTOR)];
  const allowedGames = cards.map(cardGame);
  let storage;
  try { storage = window.localStorage; } catch { /* Navegação privada. */ }
  let preferences = readLibraryPreferences(storage, allowedGames);
  let libraryFilter = "all";
  let mesaFilter = "favorites";
  let returnPosition = null;
  const mesa = categories.querySelector("[data-mesa]");
  const mesaOptions = document.getElementById("mesa-opcoes");
  const editFavorites = document.getElementById("favorites-edit");
  const filters = document.getElementById('library-filters');
  const empty = document.getElementById('library-empty');
  const visibleCount = document.getElementById('library-visible-count');
  const favoritesDialog = document.getElementById('favorites-dialog');
  const favoriteList = favoritesDialog?.querySelector('[data-favorites-list]');
  const cardName = card => [...card.childNodes].filter(node => node.nodeType === 3)
    .map(node => node.textContent.trim()).filter(Boolean).join(' ') || cardGame(card);
  const filterTitles = { all: 'Todos os jogos', favorites: 'Minha mesa · Favoritos', recent: 'Minha mesa · Recentes' };
  let currentCategory = null;

  const favoriteButtons = new Map();
  if (document.createElement) for (const card of cards) {
    const id = cardGame(card), info = GAME_INFO[id];
    if (!info) continue;
    const image = document.createElement("img");
    image.className = "game-card-board";
    image.alt = ""; // O nome e a proposta já descrevem o jogo ao leitor de tela.
    image.width = 248; image.height = 166;
    image.loading = "lazy"; image.decoding = "async";
    image.src = `assets/tabuleiros/${id}.png`;
    const caption = card.querySelector("small:not(.game-card-progress)");
    if (caption) caption.textContent = info.summary;
    const mode = document.createElement("small");
    mode.className = "game-card-mode";
    mode.textContent = CATEGORY_GAMES.versus.includes(id) ? "Duelo" : "Solo";
    card.prepend(image, mode);
    card.classList.add("has-board-preview");

    const star = document.createElement("button");
    star.type = "button";
    star.className = "game-info-nav game-card-favorite";
    star.setAttribute("aria-label", `Favorito: ${info.name}`);
    star.addEventListener("click", () => {
      const favorites = preferences.favorites;
      preferences = saveLibraryPreferences(storage, { ...preferences, favorites: favorites.includes(id)
        ? favorites.filter(game => game !== id) : [...favorites, id] }, allowedGames);
      showView(currentCategory, { focus: false });
      // Na mesa de favoritos, desfavoritar também remove o cartão do filtro.
      (star.hidden ? editFavorites : star)?.focus({ preventScroll: true });
    });
    favoriteButtons.set(card, star);
    card.after(star);
  }

  function refreshFavorites() {
    if (!favoriteList) return;
    favoriteList.replaceChildren();
    for (const card of cards) {
      const game = cardGame(card), label = document.createElement('label');
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox'; checkbox.checked = preferences.favorites.includes(game);
      checkbox.addEventListener('change', () => {
        preferences = saveLibraryPreferences(storage, { ...preferences, favorites: checkbox.checked
          ? [...preferences.favorites, game] : preferences.favorites.filter(id => id !== game) }, allowedGames);
        showView(currentCategory, { focus: false });
      });
      label.append(checkbox, document.createTextNode(cardName(card))); favoriteList.append(label);
    }
  }
  filters?.addEventListener('click', event => {
    const button = event.target.closest('[data-library-filter]');
    if (!button) return;
    mesaFilter = button.dataset.libraryFilter;
    returnToLibrary(null, mesaFilter, { focus: false });
  });
  editFavorites?.addEventListener('click', () => {
    refreshFavorites(); favoritesDialog?.showModal();
  });
  favoritesDialog?.querySelector('[data-dialog-close]')?.addEventListener('click', () => favoritesDialog.close());
  let restoring = false;

  function routeFromLocation() {
    const parameters = new URLSearchParams(location.search);
    const game = parameters.get("game");

    const retiredGame = retiredGameFromLocation(location);
    if (retiredGame) return { category: retiredGameCategory(retiredGame), retired: true };
    const retiredRoute =
      ["trama", "vertice"].includes(game) ||
      /\/(?:trama|vertice|divisa|orbita|lastro|vazante|enlace)\/?$/i.test(location.pathname) ||
      (!game &&
        /^#(?:game=)?(?:trama|vertice|divisa|orbita|lastro|vazante|enlace)(?:$|[/?&])/i.test(location.hash));
    if (retiredRoute) return { category: "versus" };
    return {
      filter: ["favorites", "recent"].includes(parameters.get("mesa")) ? parameters.get("mesa") : "all",
      day: game === "light" ? parameters.get("dia") : null,
      phase: game === "light" ? parameters.get("fase") : null,
      screen: parameters.get("screen") === "achievements" ? "achievements" : null,
      game: cards.some((card) => cardGame(card) === game) ? game : null,
      category: CATEGORY_GAMES[parameters.get("category")]
        ? parameters.get("category")
        : null,
    };
  }

  function recordRoute(category, game = null, position = null) {
    const url = new URL(location.href);
    url.pathname = url.pathname.replace(/(?:trama|vertice|divisa|orbita|lastro|vazante|enlace)\/?$/i, "");
    if (/^#(?:game=)?(?:trama|vertice|divisa|orbita|lastro|vazante|enlace)(?:$|[/?&])/i.test(url.hash))
      url.hash = "";
    for (const key of ["game", "category", "screen", "fase", "dia", "mesa"])
      url.searchParams.delete(key);
    if (game) url.searchParams.set("game", game);
    if (category) url.searchParams.set("category", category);
    if (libraryFilter !== "all") url.searchParams.set("mesa", libraryFilter);
    const state = position ? { intuicaoLibraryPosition: position } : null;
    if (url.href !== location.href) history.pushState(state, "", url);
  }

  function refreshCardProgress() {
    const progress = readAchievements();
    for (const card of cards) {
      const summary = card.querySelector?.(".game-card-progress");
      if (!summary) continue;
      const campaign = progress.games.find(
        (game) => game.id === cardGame(card),
      );
      const missions = progress.missions.filter(mission =>
        mission.gameId === cardGame(card) || mission.gameIds?.includes(cardGame(card)));
      summary.textContent = campaign
        ? `Campanha · ${campaign.completed} / ${campaign.total} concluídos`
        : `Missões · ${missions.filter(mission => mission.unlocked).length} / ${missions.length} conquistadas`;
    }
  }

  function showView(
    category,
    { focus = true, game = null } = {},
  ) {
    currentCategory = category;
    const playing = Boolean(game);
    const feature = document.getElementById("library-feature");
    if (feature) {
      feature.hidden = playing || Boolean(category) || libraryFilter !== "all";
      if (!feature.hidden) refreshLightFeature?.(feature);
    }
    categories.hidden = playing;
    navigation.hidden = playing;
    // O retorno global só é necessário dentro de um jogo; os filtros já oferecem “Todos”.
    back.hidden = !playing;
    title.hidden = playing;
    const backupPanel = document.getElementById("progress-backup-panel");
    if (backupPanel && !backupPanel.closest('#preferences-dialog')) backupPanel.hidden = playing;
    if (filters) filters.hidden = playing;
    if (mesaOptions) mesaOptions.hidden = playing || libraryFilter === "all";
    if (editFavorites) editFavorites.hidden = playing || libraryFilter === "all";
    mesa?.setAttribute("aria-pressed", String(libraryFilter !== "all"));
    title.textContent = [libraryFilter !== 'all' ? filterTitles[libraryFilter] : null, CATEGORY_NAMES[category]].filter(Boolean).join(' · ') || filterTitles.all;
    document
      .querySelector("#main > .intro")
      ?.classList?.toggle("library-intro-collapsed", playing);

    const visibleIds = filterLibraryGames(allowedGames, libraryFilter, preferences)
      .filter(id => !category || CATEGORY_GAMES[category]?.includes(id));
    if (visibleCount) {
      visibleCount.hidden = playing;
      visibleCount.textContent = `${visibleIds.length} ${visibleIds.length === 1 ? 'jogo' : 'jogos'}`;
    }
    for (const card of cards) {
      const gameId = cardGame(card);
      card.hidden = !visibleIds.includes(gameId);
      const favorite = preferences.favorites.includes(gameId);
      card.classList.toggle("is-favorite", favorite);
      const star = favoriteButtons.get(card);
      if (star) {
        star.hidden = card.hidden;
        star.setAttribute("aria-pressed", String(favorite));
        star.textContent = favorite ? "★" : "☆";
      }

    }
    // Move os mesmos elementos: teclado e leitura seguem a ordem visual, sem recriar handlers.
    const orderedNodes = libraryFilter === 'recent'
      ? [...visibleIds.map(id => cards.find(card => cardGame(card) === id)), ...originalLibraryNodes.filter(node => !cards.includes(node) || !visibleIds.includes(cardGame(node)))]
      : originalLibraryNodes;
    for (const node of orderedNodes) navigation.append(node);
    // Favorito e regras são botões irmãos, na mesma ordem visual e de teclado.
    for (const [card, star] of favoriteButtons) {
      const rules = navigation.querySelector(`[data-info-game="${cardGame(card)}"]`);
      card.after(star, ...(rules ? [rules] : []));
    }
    navigation.classList.toggle('library-filtered', libraryFilter !== 'all');
    if (empty) { empty.hidden = playing || visibleIds.length > 0;
      empty.textContent = libraryFilter === 'favorites' ? 'Sua mesa ainda não tem favoritos. Use Editar favoritos para escolher.'
        : 'Nenhum jogo recente por aqui. Abra um jogo para encontrá-lo na sua mesa.'; }
    navigation.querySelectorAll('.game-section-title').forEach(heading => {
      heading.hidden = Boolean(category) || libraryFilter !== 'all';
    });
    navigation.querySelectorAll('[data-info-game]').forEach(button => {
      button.hidden = !visibleIds.includes(button.dataset.infoGame);
    });
    filters?.querySelectorAll('[data-library-filter]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.libraryFilter === libraryFilter));
    });
    categories.querySelectorAll("[data-category]").forEach((button) => {
      button.setAttribute(
        "aria-pressed",
        String(libraryFilter === "all" && (button.dataset.category || null) === category),
      );
    });
    if (!playing) refreshCardProgress();
    if (focus && !playing) title?.focus({ preventScroll: true });
  }

  function restoreLibraryPosition(position) {
    if (!Number.isFinite(position?.top)) return;
    const card = cards.find((item) => cardGame(item) === position.game);
    if (card && !card.hidden) card.focus({ preventScroll: true });
    // Aguarda a grade voltar ao fluxo antes de repor a posição vertical.
    window.requestAnimationFrame?.(() => {
      if (!navigation.hidden) window.scrollTo({ top: position.top, behavior: "instant" });
    });
  }

  function returnToLibrary(category, filter = "all", { focus = true, position = null } = {}) {
    hideGames();
    libraryFilter = filter;
    recordRoute(category, null, position);
    showView(category, { focus });
    restoreLibraryPosition(position);
  }

  categories.addEventListener("click", (event) => {
    if (event.target.closest("[data-mesa]"))
      return returnToLibrary(null, mesaFilter, { focus: false });
    const button = event.target.closest("[data-category]");
    if (button) returnToLibrary(button.dataset.category || null, "all", { focus: false });
  });
  back.onclick = () => returnToLibrary(currentCategory, libraryFilter, { position: returnPosition });
  navigation.addEventListener("click", (event) => {
    const card = event.target.closest(CARD_SELECTOR);
    if (!card || restoring || navigation.hidden) return;
    // Captura antes de o jogo recolher a grade e alterar a altura da página.
    returnPosition = { game: cardGame(card), top: window.scrollY ?? 0 };
    history.replaceState({ ...history.state, intuicaoLibraryPosition: returnPosition }, "", location.href);
  }, { capture: true });
  navigation.addEventListener("click", (event) => {
    const card = event.target.closest(CARD_SELECTOR);
    if (!card) return;
    const game = cardGame(card);
    if (!restoring) recordRoute(currentCategory, game, returnPosition);
    preferences = saveLibraryPreferences(storage, recordRecentGame(preferences, game, allowedGames), allowedGames);
    showView(currentCategory, { focus: false, game });
  });

  function restoreRoute() {
    const route = routeFromLocation();
    if (route.retired) {
      const url = new URL(location.href);
      url.searchParams.delete("game");
      url.searchParams.set("category", route.category);
      url.pathname = url.pathname.replace(/(?:divisa|orbita|lastro|vazante|enlace)\/?$/i, "");
      url.hash = "";
      history.replaceState(null, "", url);
    }
    hideGames();
    libraryFilter = route.retired ? "all" : route.filter ?? "all";
    if (libraryFilter !== "all") mesaFilter = libraryFilter;
    returnPosition = history.state?.intuicaoLibraryPosition ?? null;
    showView(libraryFilter === "all" ? route.category || null : null, {
      focus: false,
      game: route.game,
    });
    if (!route.game) {
      if (!route.screen) restoreLibraryPosition(returnPosition);
      if (route.screen === "achievements") achievementPanel?.open();
      return;
    }
    restoring = true;
    try {
      cards.find((card) => cardGame(card) === route.game).click();
      if (route.game === "light" && (route.phase !== null || route.day !== null))
        restoreLightPhase?.(route.phase, route.day);
    } finally {
      restoring = false;
    }
    if (route.screen === "achievements") achievementPanel?.open();
  }

  window.addEventListener("popstate", () => { achievementPanel?.close(); restoreRoute(); });
  window.addEventListener("storage", event => {
    if (event.key === LIBRARY_PREFERENCES_KEY) {
      preferences = readLibraryPreferences(storage, allowedGames);
      if (!navigation.hidden) showView(currentCategory, { focus: false });
    }
    if (!navigation.hidden) refreshCardProgress();
  });
  restoreRoute();
}
