import { victoryTilesMarkup } from "./victory-tiles.mjs";
const campaigns = new Set([
  "light",
  "cut",
  "pacto",
  "sintonia",
  "repasse",
  "foz",
  "refugio",
  "renovo",
]);
const duels = new Set(["desvio", "broto", "cerco", "mosaico", "quinhao", "estalo", "acorde"]);
// Arte decorativa da confirmação real: não decide vitória nem lê soluções.
export function v5ResultArtMarkup(game, { animate = true } = {}) {
  if (!campaigns.has(game) && !duels.has(game)) return "";
  return (
    '<span class="v5-celebration ' +
    (animate ? "v5-celebration-motion" : "v5-celebration-static") +
    '" aria-hidden="true"><img class="v5-result-emblem" src="./platform-assets/game-emblems-v7/' +
    game +
    '.svg" alt="" width="52" height="52">' +
    victoryTilesMarkup({ animate }) +
    "</span>"
  );
}
