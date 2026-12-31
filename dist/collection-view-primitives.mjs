// Convenções visuais compartilhadas entre a coleção, o tabuleiro e os controles.
export const ICONS = ["●", "▲", "■", "◆"],
  NAMES = ["círculo", "triângulo", "quadrado", "losango"],
  COLORS = [
    "#a9d69b",
    "#c6b0e4",
    "#f0bf80",
    "#91cbd9",
    "#e3d173",
    "#e7a4a0",
    "#aabfe3",
    "#86cbbb",
    "#d5b18b",
    "#b9a4da",
  ];
export const esc = (x) =>
  String(x ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
export const arrowSVG = (a) =>
  `<svg viewBox="0 0 64 64" aria-hidden="true">` +
  `<path d="${
    a === "H"
      ? "M12 32H52M12 32L23 21M12 32L23 43M52 32L41 21M52 32L41 43"
      : "M32 12V52M32 12L21 23M32 12L43 23M32 52L21 41M32 52L43 41"
  }" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>` +
  `</svg>`;
export const coord = (i, l) => `L${Math.floor(i / l.cols) + 1}C${(i % l.cols) + 1}`;
