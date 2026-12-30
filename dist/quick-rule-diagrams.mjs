// Ilustrações esquemáticas originais. Cada desenho demonstra apenas a regra ao lado,
// sem depender de cor, revelar soluções de campanha ou simular um tabuleiro ativo.
import { pieceSymbol as renovoSymbol } from "./logica/games/renovo/art.mjs";
const C = {
  ink: "#345747",
  green: "#438865",
  pale: "#e5eedc",
  paper: "#fffdf5",
  amber: "#dfa93b",
  blue: "#527fac",
  violet: "#8e78b4",
  line: "#c7c9b2",
  red: "#b94d40",
  stone: "#777d74",
};
const box = (x, y, w, h, fill = C.paper, stroke = C.line, r = 4) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`;
const line = (x, y, X, Y, stroke = C.ink, w = 2.8, dash = "") =>
  `<path d="M${x} ${y}L${X} ${Y}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" fill="none"${dash ? ' stroke-dasharray="' + dash + '"' : ""}/>`;
const disk = (x, y, r = 8, fill = C.green, stroke = C.ink) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`;
const label = (x, y, v, size = 13, fill = C.ink) =>
  `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-size="${size}" font-weight="800" fill="${fill}" font-family="Nunito,system-ui,sans-serif">${v}</text>`;
const arrow = (x, y, X, Y, color = C.ink) => {
  const a = Math.atan2(Y - y, X - x),
    b = 7,
    t = 0.58;
  return (
    line(x, y, X, Y, color, 2.5) +
    line(X, Y, X - b * Math.cos(a - t), Y - b * Math.sin(a - t), color, 2.5) +
    line(X, Y, X - b * Math.cos(a + t), Y - b * Math.sin(a + t), color, 2.5)
  );
};
const tick = (x = 126, y = 17) =>
  disk(x, y, 9, C.green, C.green) +
  `<path d="M${x - 4} ${y}l3 3 5-6" fill="none" stroke="white" stroke-width="2" stroke-linecap="round"/>`;
const cross = (x, y) =>
  line(x - 5, y - 5, x + 5, y + 5, C.red, 2.7) + line(x + 5, y - 5, x - 5, y + 5, C.red, 2.7);
const shape = (x, y, kind, fill = C.green, s = 8) =>
  kind === 0
    ? disk(x, y, s, fill)
    : kind === 1
      ? `<path d="M${x} ${y - s}l${s} ${2 * s}h${-2 * s}z" fill="${fill}" stroke="${C.ink}" stroke-width="1.5" stroke-linejoin="round"/>`
      : kind === 2
        ? box(x - s, y - s, s * 2, s * 2, fill, C.ink, 2)
        : `<path d="M${x} ${y - s}L${x + s} ${y} ${x} ${y + s} ${x - s} ${y}z" fill="${fill}" stroke="${C.ink}" stroke-width="1.5" stroke-linejoin="round"/>`;
const team = (x, y, t = 0, s = 8) => shape(x, y, t ? 3 : 0, t ? C.amber : C.green, s);
const row = (n = 3, x = 19, y = 32, s = 34, fills = []) =>
  Array.from({ length: n }, (_, i) => box(x + i * s, y, s, s, fills[i] || C.paper)).join("");
const grid = (r = 3, c = 3, x = 30, y = 9, s = 23, fills = {}) =>
  Array.from({ length: r * c }, (_, i) =>
    box(x + (i % c) * s, y + Math.floor(i / c) * s, s, s, fills[i] || C.paper, C.line, 2),
  ).join("");
const leaf = (x, y, fill = C.green) =>
  `<path d="M${x - 9} ${y + 7}Q${x - 10} ${y - 11} ${x + 9} ${y - 9}Q${x + 13} ${y + 7} ${x - 9} ${y + 7}Z" fill="${fill}" stroke="${C.ink}" stroke-width="1.5"/>` +
  line(x - 9, y + 7, x + 6, y - 6, C.ink, 1.5);
const seed = (x, y, fill = C.amber, size = 1) =>
  `<ellipse cx="${x}" cy="${y}" rx="${6 * size}" ry="${9 * size}" transform="rotate(35 ${x} ${y})" fill="${fill}" stroke="${C.ink}" stroke-width="1.5"/>`;
const bud = (x, y, fill = C.violet) =>
  `<path d="M${x} ${y + 8}Q${x - 14} ${y - 2} ${x - 6} ${y - 9}Q${x} ${y - 11} ${x + 6} ${y - 9}Q${x + 14} ${y - 2} ${x} ${y + 8}Z" fill="${fill}" stroke="${C.ink}" stroke-width="1.5"/>`;
const flower = (x, y, fill = C.green) =>
  Array.from({ length: 5 }, (_, i) =>
    disk(
      x + 7 * Math.cos((i * 2 * Math.PI) / 5),
      y + 7 * Math.sin((i * 2 * Math.PI) / 5),
      5,
      fill,
      C.ink,
    ),
  ).join("") + disk(x, y, 4, C.amber);
const wall = (x, y) =>
  box(x - 10, y - 10, 20, 20, C.stone, C.ink, 2) + line(x - 6, y + 6, x + 6, y - 6, C.paper, 1.6);
const number = (x, y, v, fill = C.pale) =>
  box(x - 12, y - 12, 24, 24, fill, C.ink, 5) + label(x, y, v);
const fruit = (x, y, t) =>
  t === 0
    ? seed(x, y, C.amber)
    : t === 1
      ? disk(x, y, 8, "#c75a43", C.ink) + leaf(x + 5, y - 8)
      : disk(x, y, 8, C.violet, C.ink) + disk(x - 2, y - 2, 2, C.paper, C.paper);
const route = (points, color = C.blue) =>
  points
    .slice(1)
    .map((p, i) => arrow(...points[i], ...p, color))
    .join("");
const mini = (content) =>
  `<svg viewBox="0 0 144 94" class="quick-rule-diagram" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">${box(2, 2, 140, 90, "#f7f3e6", "#d6cfb8", 12)}${content}</svg>`;
const rays = () =>
  disk(17, 72, 7, C.amber) +
  line(24, 72, 70, 72, C.amber, 4) +
  line(59, 82, 81, 60, C.ink, 4) +
  line(70, 70, 70, 28, C.amber, 4) +
  disk(70, 19, 9, C.paper, C.amber) +
  disk(70, 19, 3, C.amber, C.amber);
const trio = (x, y) =>
  line(x, y, x + 40, y, C.green, 3) +
  line(x + 40, y, x + 40, y + 37, C.green, 3) +
  renovoSymbol("S", x, y, 10) +
  renovoSymbol("B", x + 40, y, 10) +
  renovoSymbol("F", x + 40, y + 37, 10);
const marker = (x, y, n) => leaf(x - 2, y - 2) + label(x + 9, y + 10, n, 9);
const hatch = (x, y, w, h) =>
  box(x, y, w, h, "#e2dfc9", C.line, 2) +
  Array.from({ length: 4 }, (_, i) =>
    line(
      x + 4,
      y + 6 + (i * (h - 12)) / 3,
      x + w - 4,
      y + 6 + (i * (h - 12)) / 3,
      C.ink,
      1.5,
      "3 3",
    ),
  ).join("");
const bell = (x, y, kind) => {
  const body = `<g transform="translate(${x} ${y})"><path d="M-8 -7Q0 -12 8 -7L10 7Q0 11 -10 7Z" fill="#fae6b8" stroke="${C.ink}" stroke-width="1.2"/><path d="M-2 -10q2-4 4 0M0 10v2" fill="none" stroke="${C.ink}" stroke-width="1.5" stroke-linecap="round"/>`;
  const symbols = [
    '<path d="M-4 3Q-6-5 5-4Q5 5-4 3Z" fill="#345747"/>',
    '<path d="M0-5Q-8 5 0 5Q8 5 0-5Z" fill="#345747"/>',
    '<circle cx="0" cy="0" r="3.2" fill="#345747"/><path d="M0-6v2M0 4v2M-6 0h2M4 0h2" stroke="#345747" stroke-width="1.2"/>',
  ];
  return body + symbols[kind] + "</g>";
};
const trapped = (x) =>
  box(x, 24, 34, 48, C.paper, C.line, 5) +
  team(x + 17, 48, 1, 5) +
  [
    [-9, 0],
    [9, 0],
    [0, -12],
    [0, 12],
  ]
    .map(([a, b]) => box(x + 17 + a - 3, 48 + b - 3, 6, 6, C.stone, C.ink, 1))
    .join("");
const tableau = (x, y, mirror = false) =>
  grid(1, 3, x, y, 19, mirror ? { 2: C.stone } : {}) +
  team(x + 9.5, y + 9.5, 0, 6) +
  (mirror ? wall(x + 28.5, y + 9.5) : arrow(x + 17, y + 9.5, x + 42, y + 9.5, C.green));
const diagrams = {
  light: [
    rays() + tick(),
    line(16, 24, 68, 24, C.amber, 4) +
      line(45, 44, 113, 44, C.blue, 4) +
      tick() +
      box(65, 57, 15, 23, C.stone, C.ink, 2) +
      line(18, 68, 63, 68, C.amber, 4),
    disk(30, 45, 12, C.amber) +
      shape(30, 45, 0, C.paper, 4) +
      arrow(48, 45, 102, 45, C.amber) +
      disk(116, 45, 11, C.paper, C.amber) +
      shape(116, 45, 0, C.amber, 4) +
      tick(),
  ],
  cut: [
    box(21, 21, 102, 43, C.paper, C.ink) +
      `<path d="M22.5 26Q22.5 22.5 26 22.5H72V62.5H26Q22.5 62.5 22.5 59Z" fill="${C.violet}"/>` +
      line(72, 15, 72, 70, C.ink, 2.2) +
      label(72, 77, "50%", 15) +
      tick(),
    box(22, 19, 100, 54, C.violet, C.ink) +
      box(61, 34, 28, 25, C.paper, C.ink) +
      line(61, 34, 89, 59, C.red, 2) +
      line(89, 34, 61, 59, C.red, 2),
    line(25, 47, 118, 47, C.line, 5) +
      line(60, 47, 84, 47, C.green, 6) +
      line(60, 39, 60, 56, C.ink, 1.5) +
      line(84, 39, 84, 56, C.ink, 1.5) +
      label(60, 67, "47", 11) +
      label(84, 67, "53", 11) +
      label(72, 25, "50%", 15) +
      tick(),
  ],
  pacto: [
    grid(2, 4, 24, 22, 24) +
      [0, 1, 2, 3].map((v, i) => shape(36 + 24 * i, 34, v, C.green, 7)).join("") +
      shape(36, 58, 0, C.green, 7) +
      disk(29, 66, 2, C.ink) +
      shape(60, 58, 1, C.green, 7),
    row(8, 8, 34, 16) +
      [0, 0, 1, 1, 2, 2, 3, 3]
        .map((v, i) => shape(16 + i * 16, 42, v, [C.green, C.amber, C.blue, C.violet][v], 5))
        .join("") +
      label(72, 63, "2 + 2 + 2 + 2", 13) +
      tick(),
    row(2, 22, 16, 25) +
      shape(34.5, 28.5, 0) +
      shape(59.5, 28.5, 0) +
      tick(87, 28) +
      row(3, 22, 51, 25) +
      [0, 1, 2].map((i) => shape(34.5 + i * 25, 63.5, 0)).join("") +
      cross(118, 63),
  ],
  sintonia: [
    tableau(13, 15) + tableau(13, 56) + arrow(88, 46, 119, 46, C.green) + label(103, 18, "→", 20),
    grid(2, 3, 36, 12, 21, { 4: C.stone }) +
      team(46.5, 22.5, 0, 6) +
      arrow(55, 22.5, 85, 22.5, C.green) +
      team(46.5, 43.5, 0, 6) +
      wall(67.5, 43.5) +
      cross(103, 44),
    disk(43, 31, 13, C.paper, C.amber) +
      team(43, 31, 0, 8) +
      disk(100, 62, 13, C.paper, C.amber) +
      team(100, 62, 0, 8) +
      tick(),
  ],
  repasse: [
    number(34, 45, "2") +
      arrow(50, 40, 100, 40, C.green) +
      arrow(50, 51, 100, 66, C.green) +
      label(113, 40, "+2") +
      label(113, 67, "+2"),
    number(20, 46, "2") +
      box(40, 34, 25, 24, C.paper, C.line) +
      arrow(34, 46, 87, 46, C.green) +
      number(103, 46, "3") +
      label(103, 75, "→ 5", 14) +
      tick(),
    grid(2, 3, 18, 17, 23) +
      box(91, 31, 43, 33, C.pale, C.ink, 6) +
      label(112, 46, "5 / 5", 13) +
      tick(125, 18),
  ],
  foz: [
    disk(29, 45, 9, C.paper) +
      disk(73, 45, 9, C.paper) +
      disk(116, 45, 10, C.blue) +
      label(116, 45, "0", 12, C.paper) +
      arrow(40, 45, 62, 45, C.blue) +
      arrow(84, 45, 103, 45, C.blue),
    disk(26, 22, 8, C.paper) +
      disk(26, 70, 8, C.paper) +
      disk(76, 46, 8, C.paper) +
      disk(119, 46, 10, C.blue) +
      label(119, 46, "0", 12, C.paper) +
      route(
        [
          [34, 25],
          [65, 42],
        ],
        C.blue,
      ) +
      route(
        [
          [34, 66],
          [65, 51],
        ],
        C.blue,
      ) +
      arrow(87, 46, 106, 46, C.blue),
    route(
      [
        [28, 47],
        [65, 47],
        [106, 47],
      ],
      C.blue,
    ) +
      number(21, 47, "2") +
      disk(72, 47, 8, C.paper) +
      number(118, 47, "0", C.pale) +
      label(43, 23, "1", 11) +
      label(94, 23, "2", 11) +
      tick(),
  ],
  refugio: [
    grid(2, 3, 37, 22, 24) +
      hatch(61, 22, 24, 24) +
      hatch(61, 46, 24, 24) +
      marker(49, 34, 1) +
      marker(97, 58, 2) +
      tick(),
    row(3, 14, 31, 38, [C.pale, C.paper, "#fae6b8"]) +
      hatch(52, 31, 38, 38) +
      marker(33, 50, 1) +
      marker(109, 50, 2) +
      arrow(48, 50, 63, 50, C.green) +
      arrow(96, 50, 81, 50, C.green) +
      tick(),
    grid(2, 2, 42, 20, 31, { 0: C.pale, 3: "#fae6b8" }) +
      hatch(73, 20, 31, 31) +
      hatch(42, 51, 31, 31) +
      marker(58, 36, 1) +
      marker(89, 67, 2) +
      line(59, 36, 88, 67, C.red, 2.2, "4 3") +
      cross(73, 50),
  ],
  renovo: [
    trio(33, 26) + tick(),
    trio(33, 26) + label(50, 17, "↔", 12) + label(91, 46, "↕", 12) + tick(),
    line(20, 20, 120, 72, C.green, 3) + line(20, 72, 120, 20, C.amber, 3) + cross(70, 46),
  ],
  desvio: [
    grid(3, 3, 38, 12, 23, { 3: C.pale, 4: C.pale, 5: C.pale }) +
      label(50, 47, "↔", 15) +
      label(73, 47, "↔", 15) +
      label(96, 47, "↕", 15) +
      disk(73, 47, 12, "none", C.green),
    grid(3, 3, 38, 12, 23, { 3: C.pale, 4: C.stone, 5: C.pale }) +
      label(73, 47, "×", 14, C.paper) +
      arrow(43, 47, 60, 47, C.green) +
      arrow(85, 47, 103, 47, C.green),
    row(3, 21, 27, 34, [C.stone, C.stone, C.stone]) +
      [38, 72, 106].map((x) => label(x, 44, "×", 18, C.paper)).join("") +
      label(72, 73, "0", 14),
  ],
  broto: [
    grid(3, 3, 38, 9, 24) +
      seed(74, 45) +
      bud(74, 21, C.green) +
      bud(98, 45, C.green) +
      arrow(74, 36, 74, 30, C.green) +
      arrow(83, 45, 89, 45, C.green),
    bud(39, 47, C.green) +
      label(39, 22, "↔", 16) +
      arrow(39, 83, 39, 59, C.green) +
      arrow(60, 47, 89, 47) +
      flower(111, 47) +
      label(111, 76, "+1", 14),
    [0, 1]
      .map(
        (i) =>
          team(20, 25 + i * 44, i, 8) +
          [0, 1, 2, 3, 4, 5, 6, 7]
            .map((j) => seed(37 + j * 13, 25 + i * 44, i ? C.amber : C.green, 0.63))
            .join(""),
      )
      .join(""),
  ],
  cerco: [
    grid(3, 3, 38, 10, 24) + team(74, 22) + arrow(74, 35, 74, 54, C.green) + tick(),
    grid(3, 3, 38, 10, 24, { 1: C.stone }) + wall(74, 22) + team(74, 46) + tick(),
    [8, 46, 84].map(trapped).join("") + label(132, 48, "0", 14),
  ],
  mosaico: [
    box(15, 25, 40, 40, C.paper, C.ink) +
      `<path d="M17 27h36v36z" fill="${C.green}"/><path d="M17 27v36h36z" fill="${C.amber}"/>` +
      arrow(65, 45, 91, 45) +
      box(99, 25, 40, 40, C.paper, C.ink) +
      `<path d="M101 27h36l-36 36z" fill="${C.amber}"/><path d="M137 27v36h-36z" fill="${C.green}"/>`,
    grid(2, 2, 43, 16, 29) +
      `<path d="M45 18L70 43H45zM74 18L99 43H74zM45 47H70L45 72z" fill="${C.green}"/><path d="M74 47H99L74 72z" fill="${C.amber}"/>` +
      disk(72, 45, 6, C.green, C.ink) +
      label(119, 44, "+1", 13),
    grid(
      5,
      5,
      19,
      9,
      15,
      Object.fromEntries(Array.from({ length: 25 }, (_, i) => [i, i % 3 ? C.pale : "#fae6b8"])),
    ) +
      team(109, 30, 0, 8) +
      label(127, 30, "8") +
      team(109, 61, 1, 8) +
      label(127, 61, "5") +
      tick(110, 14),
  ],
  quinhao: [
    [0, 1, 2]
      .map((v, i) => box(18 + i * 36, 12, 31, 29, "#efe4c9", C.line, 7) + fruit(33 + i * 36, 26, v))
      .join("") +
      arrow(69, 41, 69, 59, C.ink) +
      team(69, 74, 1, 7) +
      team(29, 74, 0, 7) +
      team(109, 74, 0, 7),
    team(34, 45, 0, 12) +
      team(110, 45, 1, 12) +
      arrow(51, 33, 90, 33, C.green) +
      arrow(93, 61, 53, 61, C.amber),
    fruit(20, 26, 0) +
      fruit(44, 26, 1) +
      fruit(68, 26, 2) +
      label(109, 26, "+5", 15) +
      fruit(31, 64, 0) +
      fruit(56, 64, 2) +
      label(109, 64, "+2", 15),
  ],
  estalo: [
    bud(29, 46, C.green) +
      label(29, 46, "→", 13, C.paper) +
      arrow(52, 45, 88, 45) +
      bud(111, 46, C.green) +
      label(111, 46, "↓", 13, C.paper) +
      tick(),
    bud(22, 24, C.green) +
      arrow(33, 24, 53, 24) +
      bud(65, 24, C.amber) +
      arrow(65, 35, 65, 54) +
      bud(65, 66, C.amber) +
      arrow(77, 66, 101, 66) +
      wall(115, 66),
    [26, 54, 82]
      .map((x) => seed(x, 31, C.green) + line(x - 7, 31, x + 7, 31, C.paper, 2))
      .join("") +
      tick(115, 31) +
      [26, 54, 82].map((x) => seed(x, 65, C.amber)).join("") +
      label(115, 65, "…", 15),
  ],
  acorde: [
    grid(3, 3, 38, 11, 23, { 3: C.pale, 4: C.pale, 5: C.pale }) +
      bell(49.5, 45.5, 0) +
      bell(72.5, 45.5, 1) +
      bell(95.5, 45.5, 2) +
      arrow(22, 45, 39, 45, C.green),
    grid(3, 3, 38, 11, 23, { 2: "#fae6b8", 5: "#fae6b8", 8: "#fae6b8" }) +
      bell(95.5, 22.5, 0) +
      box(86, 36, 19, 19, C.amber, C.ink) +
      bell(95.5, 68.5, 1) +
      arrow(116, 20, 116, 72, C.amber),
    [0, 1, 2]
      .map((v, i) => bell(24, 20 + i * 27, v) + bell(52, 20 + i * 27, v) + tick(80, 20 + i * 27))
      .join("") + label(113, 47, "3", 22),
  ],
};
export function quickRuleDiagram(game, index) {
  const content = diagrams[game]?.[index];
  return content ? mini(content) : "";
}
export const ILLUSTRATED_RULE_GAMES = Object.freeze(Object.keys(diagrams));
