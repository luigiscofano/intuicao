// A apresentação das caixas e setas é derivada da tentativa, sem executar repasses.
const ARROWS = { up: "↑", right: "→", down: "↓", left: "←" };
const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char],
  );
export const coordinates = (piece) => "linha " + (piece.row + 1) + ", coluna " + (piece.col + 1);

export function boxName(side, index) {
  return side === "top"
    ? "caixa acima da coluna " + (index + 1)
    : side === "bottom"
      ? "caixa abaixo da coluna " + (index + 1)
      : "caixa à " + (side === "left" ? "esquerda" : "direita") + " da linha " + (index + 1);
}
export function recipientName(to, level) {
  return to.kind === "box"
    ? boxName(to.side, to.index)
    : "peça da " + coordinates(level.pieces[to.index]);
}
export function transferSummary(transfers, level) {
  return transfers.map((t) => recipientName(t.to, level) + " recebe +" + t.value).join("; ");
}
export function levelLesson(level) {
  return String(level.discovery ?? "Observe quem precisa receber antes de sair.").replace(
    /^Nesta fase, o jogador precisa perceber que\s*/i,
    "",
  );
}

export function arrowsMarkup(piece) {
  return piece.directions
    .map(
      (direction) =>
        '<span class="r-arrow r-arrow-' +
        direction +
        '" aria-hidden="true">' +
        ARROWS[direction] +
        "</span>",
    )
    .join("");
}
export function boxMarkup(side, index, row, col, current, level) {
  const value = current().boxes[side][index],
    target = level.targets[side][index],
    status = value === target ? "exact" : value > target ? "over" : "pending",
    symbol = status === "exact" ? "✓" : status === "over" ? "!" : "○";
  return (
    '<div id="r-box-' +
    side +
    "-" +
    index +
    '" class="r-edge-box ' +
    status +
    '" style="grid-row:' +
    row +
    ";grid-column:" +
    col +
    '" role="img" aria-label="' +
    esc(boxName(side, index)) +
    ": " +
    value +
    " de " +
    target +
    ", " +
    (status === "exact"
      ? "meta exata"
      : status === "over"
        ? "meta ultrapassada"
        : "meta incompleta") +
    '"><span class="r-box-state" aria-hidden="true">' +
    symbol +
    '</span><span class="r-box-total"><span class="r-box-current">' +
    value +
    '</span><span class="r-box-target"><span class="r-box-divider">/ </span>' +
    target +
    '</span></span><span class="r-gain" aria-hidden="true"></span></div>'
  );
}
