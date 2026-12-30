/** Repete somente uma escolha completa e idêntica; nunca uma etapa intermediária. */
const CONFIRMABLE_ACTIONS = Object.freeze({
  enlace: ["pin"],
  vazante: ["cell", "pass"],
  mosaico: ["cell", "orientation"],
  quinhao: ["basket"],
  estalo: ["cell", "aim"],
  dobra: ["edge"],
  acorde: ["cell", "pass"],
  lastro: ["destination", "advance", "next-round"],
});

function sameChoice(left, right) {
  if (!left || !right) return false;
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length && keys.every((key) => left[key] === right[key]);
}

export function directDuel(gameId) {
  return ["mosaico", "quinhao", "estalo", "acorde"].includes(gameId);
}

// Dicas de treino mostram a mesma prévia que uma escolha humana completa.
export function directPreviewAction(gameId, move) {
  if (gameId === "quinhao")
    return { type: "basket", basket: move.type === "offer" ? move.start : move.basket };
  if (gameId === "acorde" && move.type === "pass") return { type: "pass" };
  return { type: "cell", cell: move.cell };
}

export function canRepeatChoice(gameId, action) {
  return Boolean(CONFIRMABLE_ACTIONS[gameId]?.includes(action?.type));
}

export function repeatsPendingChoice(gameId, previousAction, action, pendingMove, nextMove) {
  // No Mosaico, tocar a casa após ajustar a orientação confirma a prévia exata.
  if (gameId === "mosaico" && action?.type === "cell" && previousAction?.type === "orientation") {
    return sameChoice(pendingMove, nextMove);
  }
  // No Estalo, a vagem também confirma a direção que já foi preparada ao lado.
  if (
    gameId === "estalo" &&
    action?.type === "cell" &&
    previousAction?.cell === action.cell &&
    ["cell", "aim"].includes(previousAction.type)
  ) {
    return sameChoice(pendingMove, nextMove);
  }
  return (
    canRepeatChoice(gameId, action) &&
    sameChoice(previousAction, action) &&
    sameChoice(pendingMove, nextMove)
  );
}

/** O atalho indica a última etapa, sem sugerir que uma origem incompleta basta. */
export function repeatChoiceHelp(gameId, action) {
  const names = {
    pin: "no último pino",
    cell:
      gameId === "vazante"
        ? "no destino"
        : gameId === "estalo"
          ? "na mesma vagem"
          : "na mesma casa",
    orientation: "na casa escolhida ou na mesma orientação",
    basket: "no mesmo cesto",
    aim: "na mesma direção",
    edge: "na mesma borda",
    destination: "no mesmo destino",
    advance: "no mesmo destino",
    pass: "no passe",
    "next-round": "em Preparar segunda rodada",
  };
  return canRepeatChoice(gameId, action)
    ? `Clique ou toque de novo ${names[action.type]} para confirmar.`
    : "Complete a jogada; repita a última escolha para confirmar.";
}
