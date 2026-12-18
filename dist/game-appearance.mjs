// Preferência visual fica fora do save: trocar o estilo não toca na partida.
const choices = new Map();

export function createGameAppearance(host, game, scope = globalThis) {
  const key = `intuicao.visual.${game}.v1`;
  let current = choices.get(key) ?? "updated";
  try {
    const saved = scope.localStorage?.getItem(key);
    if (saved === "classic" || saved === "updated") current = saved;
  } catch {
    // Em navegação restrita, a preferência permanece disponível nesta sessão.
  }
  const apply = () => { host.setAttribute?.("data-game-appearance", current); };
  function mount(anchor, position = "beforeend") {
    apply();
    if (!anchor?.insertAdjacentHTML) return;
    anchor.insertAdjacentHTML(position, `<label class="game-appearance-control">
      <span>Visual</span>
      <select aria-label="Visual do jogo">
        <option value="updated">Atualizado</option>
        <option value="classic">Clássico</option>
      </select>
    </label>`);
    const container = position === "afterend" ? anchor.parentElement : anchor;
    const selector = container.querySelector(".game-appearance-control select");
    selector.value = current;
    selector.onchange = () => {
      current = selector.value === "classic" ? "classic" : "updated";
      choices.set(key, current);
      apply();
      try {
        scope.localStorage?.setItem(key, current);
      } catch {
        // Alteração de aparência continua funcionando sem armazenamento.
      }
    };
  }
  return { mount, leave: () => { host.removeAttribute?.("data-game-appearance"); } };
}
