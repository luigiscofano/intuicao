// O visual aprovado é único. Preferências antigas ficam inertes, sem tocar nos saves.
export function createGameAppearance(host) {
  return {
    mount: () => host.setAttribute?.("data-game-appearance", "updated"),
    leave: () => host.removeAttribute?.("data-game-appearance"),
  };
}
