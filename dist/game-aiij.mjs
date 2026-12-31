/** Artes decorativas aprovadas. Não representam controles nem alteram regras. */
export const APPROVED_GAME_ART = Object.freeze({
  "light": "platform-assets/light-aiij-aprovada.svg",
  "cut": "platform-assets/cut-aiij-aprovada.svg",
  "elo": "platform-assets/elo-aiij-aprovada.svg",
  "repasse": "platform-assets/repasse-aiij-aprovada.svg",
  "broto": "platform-assets/broto-aiij-aprovada.svg",
  "cerco": "platform-assets/cerco-aiij-aprovada.svg",
  "mosaico": "platform-assets/mosaico-aiij-aprovada.svg",
  "acorde": "platform-assets/acorde-aiij-aprovada.svg",
  "prumo": "platform-assets/prumo-aiij-aprovada.svg",
  "pacto": "platform-assets/pacto-aiij-aprovada.svg",
  "quinhao": "platform-assets/quinhao-aiij-aprovada.svg",
  "sintonia": "platform-assets/sintonia-aiij-aprovada.svg",
  "estalo": "platform-assets/estalo-aiij-aprovada.svg",
  // Reutiliza as cinco artes aprovadas anteriores, sem redesenhá-las.
  "foz": "platform-assets/foz-aiij-mosaico.svg",
  "mirante": "platform-assets/mirante-aiij-a.svg",
  "renovo": "platform-assets/renovo-aiij-c1.svg",
  "pulso": "platform-assets/pulso-aiij-azulejo.svg",
  "refugio": "platform-assets/refugio-aiij-folhas.svg",
  "desvio": "assets/desvio-aiij.svg",
});
export function updateGameArt(image, gameId) {
  const source = APPROVED_GAME_ART[gameId];
  image.hidden = !source;
  if (source) image.setAttribute("src", source);
  else image.removeAttribute("src");
}
