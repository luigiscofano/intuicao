// A retirada afeta o catálogo, não apaga os saves nem os módulos de recuperação.
export const RETIRED_GAME_IDS = Object.freeze([
  "divisa",
  "orbita",
  "lastro",
  "vazante",
  "enlace",
  "dobra",
  "elo",
  "prumo",
  "pulso",
  "mirante",
]);
export const isRetiredGame = (id) => RETIRED_GAME_IDS.includes(id);

// Links antigos levam à categoria original, sem reabrir ou apagar partidas.
export const retiredGameCategory = (id) =>
  ["lastro", "vazante", "enlace", "dobra"].includes(id) ? "versus" : "logica";
export function retiredGameFromLocation(location) {
  const game = new URLSearchParams(location.search).get("game");
  if (isRetiredGame(game)) return game;
  const path = location.pathname.match(/\/([^/]+)\/?$/)?.[1]?.toLowerCase();
  if (isRetiredGame(path)) return path;
  const hash = location.hash.match(/^#(?:game=)?([^/?&]+)/i)?.[1]?.toLowerCase();
  return isRetiredGame(hash) ? hash : null;
}
