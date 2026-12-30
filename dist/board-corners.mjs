// As quatro casas externas acompanham a moldura sem recortar peças ou eixos.
export function boardCornerClasses(index, rows, cols) {
  if (!Number.isInteger(index) || rows < 1 || cols < 1 || index < 0 || index >= rows * cols)
    return "";
  const row = Math.floor(index / cols),
    col = index % cols;
  return [
    row === 0 && col === 0 && "board-corner-tl",
    row === 0 && col === cols - 1 && "board-corner-tr",
    row === rows - 1 && col === 0 && "board-corner-bl",
    row === rows - 1 && col === cols - 1 && "board-corner-br",
  ]
    .filter(Boolean)
    .join(" ");
}
