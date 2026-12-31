/** Emblemas aprovados em vídeo em 11/11/2026. Função visual pura, sem lógica de partida. */
import { versusFrontIcon } from "./versus-mascot-art.mjs";
import { renderFruitArt } from "./versus/games/quinhao/fruit-art.mjs";
const A = {
  "fruits": [0, 1, 2].map((fruit) => renderFruitArt(fruit, true, true)),
  "tiles": [
    '<svg class="vva-mosaico-tile" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><rect x="3" y="3" width="94" height="94" rx="8" class="vva-mosaico-tile-body"/><g class="vva-mosaico-corner vva-mosaico-color-0"><path d="M5 5H37L5 37Z"/><circle cx="14" cy="14" r="3.6"/></g><g class="vva-mosaico-corner vva-mosaico-color-0"><path d="M95 5V37L63 5Z"/><circle cx="86" cy="14" r="3.6"/></g><g class="vva-mosaico-corner vva-mosaico-color-1"><path d="M95 95H63L95 63Z"/><path d="M86 81.3L90.7 86L86 90.7L81.3 86Z"/></g><g class="vva-mosaico-corner vva-mosaico-color-1"><path d="M5 95V63L37 95Z"/><path d="M14 81.3L18.7 86L14 90.7L9.3 86Z"/></g><circle cx="50" cy="50" r="6" class="vva-mosaico-tile-center"/></svg>',
    '<svg class="vva-mosaico-tile" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><rect x="3" y="3" width="94" height="94" rx="8" class="vva-mosaico-tile-body"/><g class="vva-mosaico-corner vva-mosaico-color-1"><path d="M5 5H37L5 37Z"/><path d="M14 9.3L18.7 14L14 18.7L9.3 14Z"/></g><g class="vva-mosaico-corner vva-mosaico-color-0"><path d="M95 5V37L63 5Z"/><circle cx="86" cy="14" r="3.6"/></g><g class="vva-mosaico-corner vva-mosaico-color-0"><path d="M95 95H63L95 63Z"/><circle cx="86" cy="86" r="3.6"/></g><g class="vva-mosaico-corner vva-mosaico-color-1"><path d="M5 95V63L37 95Z"/><path d="M14 81.3L18.7 86L14 90.7L9.3 86Z"/></g><circle cx="50" cy="50" r="6" class="vva-mosaico-tile-center"/></svg>',
    '<svg class="vva-mosaico-tile" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><rect x="3" y="3" width="94" height="94" rx="8" class="vva-mosaico-tile-body"/><g class="vva-mosaico-corner vva-mosaico-color-1"><path d="M5 5H37L5 37Z"/><path d="M14 9.3L18.7 14L14 18.7L9.3 14Z"/></g><g class="vva-mosaico-corner vva-mosaico-color-1"><path d="M95 5V37L63 5Z"/><path d="M86 9.3L90.7 14L86 18.7L81.3 14Z"/></g><g class="vva-mosaico-corner vva-mosaico-color-0"><path d="M95 95H63L95 63Z"/><circle cx="86" cy="86" r="3.6"/></g><g class="vva-mosaico-corner vva-mosaico-color-0"><path d="M5 95V63L37 95Z"/><circle cx="14" cy="86" r="3.6"/></g><circle cx="50" cy="50" r="6" class="vva-mosaico-tile-center"/></svg>',
    '<svg class="vva-mosaico-tile" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><rect x="3" y="3" width="94" height="94" rx="8" class="vva-mosaico-tile-body"/><g class="vva-mosaico-corner vva-mosaico-color-0"><path d="M5 5H37L5 37Z"/><circle cx="14" cy="14" r="3.6"/></g><g class="vva-mosaico-corner vva-mosaico-color-1"><path d="M95 5V37L63 5Z"/><path d="M86 9.3L90.7 14L86 18.7L81.3 14Z"/></g><g class="vva-mosaico-corner vva-mosaico-color-1"><path d="M95 95H63L95 63Z"/><path d="M86 81.3L90.7 86L86 90.7L81.3 86Z"/></g><g class="vva-mosaico-corner vva-mosaico-color-0"><path d="M5 95V63L37 95Z"/><circle cx="14" cy="86" r="3.6"/></g><circle cx="50" cy="50" r="6" class="vva-mosaico-tile-center"/></svg>',
  ],
  "pods": [
    '<svg class="vva-estalo-pod-art" viewBox="0 0 100 100" aria-hidden="true"><g transform="rotate(0 50 48)"><path d="M9 48C11 12 67 11 94 48C67 85 11 84 9 48Z" fill="#E1EDCE" stroke="#39674A" stroke-width="4"/><path d="M22 34Q48 20 74 36" fill="none" stroke="#FFFCF3" stroke-width="5" stroke-linecap="round"/><path d="M29 48H70M59 35L72 48L59 61" fill="none" stroke="#30412F" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g><circle cx="83" cy="84" r="7" fill="#39674A"/></svg>',
    '<svg class="vva-estalo-pod-art" viewBox="0 0 100 100" aria-hidden="true"><g transform="rotate(0 50 48)"><path d="M9 48C11 12 67 11 94 48C67 85 11 84 9 48Z" fill="#F5E7B2" stroke="#B99B46" stroke-width="4"/><path d="M22 34Q48 20 74 36" fill="none" stroke="#FFFCF3" stroke-width="5" stroke-linecap="round"/><path d="M29 48H70M59 35L72 48L59 61" fill="none" stroke="#30412F" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g><path d="M83 76L91 84L83 92L75 84Z" fill="#B99B46"/></svg>',
    '<svg class="vva-estalo-pod-art" viewBox="0 0 100 100" aria-hidden="true"><path d="M10 43Q33 12 81 34Q48 43 10 43Z" fill="#E9E1C9" stroke="#B4AE99" stroke-width="3"/><path d="M23 61Q61 88 91 50Q60 61 23 61Z" fill="#EEE7D3" stroke="#B4AE99" stroke-width="3"/><path d="M40 42L60 61" stroke="#CCC5B0" stroke-width="2"/></svg>',
  ],
  "bells": [
    '<svg class="vva-acorde-bell" viewBox="0 0 96 100" aria-hidden="true">\n    <path class="vva-acorde-bell-loop" d="M40 14 A8 8 0 0 1 56 14"/>\n    <path class="vva-acorde-bell-body" d="M18 25 Q48 10 78 25 L86 80 Q48 92 10 80 Z"/>\n    <g transform="translate(0 7)"><path d="M25 56 C24 32 47 24 70 29 C66 53 46 65 25 56 Z" fill="currentColor"/><path d="M32 53 L61 35" stroke="#fffaf0" stroke-width="4" stroke-linecap="round"/></g>\n    <circle class="vva-acorde-bell-clapper" cx="48" cy="93" r="5"/>\n  </svg>',
    '<svg class="vva-acorde-bell" viewBox="0 0 96 100" aria-hidden="true">\n    <path class="vva-acorde-bell-loop" d="M40 14 A8 8 0 0 1 56 14"/>\n    <path class="vva-acorde-bell-body" d="M18 25 Q48 10 78 25 L86 80 Q48 92 10 80 Z"/>\n    <g transform="translate(0 7)"><path d="M23 40 Q35 25 48 40 T73 40 M23 55 Q35 40 48 55 T73 55" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></g>\n    <circle class="vva-acorde-bell-clapper" cx="48" cy="93" r="5"/>\n  </svg>',
    '<svg class="vva-acorde-bell" viewBox="0 0 96 100" aria-hidden="true">\n    <path class="vva-acorde-bell-loop" d="M40 14 A8 8 0 0 1 56 14"/>\n    <path class="vva-acorde-bell-body" d="M18 25 Q48 10 78 25 L86 80 Q48 92 10 80 Z"/>\n    <g transform="translate(0 7)"><g stroke="currentColor" stroke-width="3.5" stroke-linecap="round"><circle cx="48" cy="44" r="10" fill="currentColor"/><path d="M48 22 V16 M48 66 V72 M26 44 H20 M70 44 H76 M32 28 L28 24 M64 60 L68 64 M32 60 L28 64 M64 28 L68 24"/></g></g>\n    <circle class="vva-acorde-bell-clapper" cx="48" cy="93" r="5"/>\n  </svg>',
    '<svg class="vva-acorde-bell" viewBox="0 0 96 100" aria-hidden="true">\n    <path class="vva-acorde-bell-loop" d="M40 14 A8 8 0 0 1 56 14"/>\n    <path class="vva-acorde-bell-body" d="M18 25 Q48 10 78 25 L86 80 Q48 92 10 80 Z"/>\n    <g transform="translate(0 7)"><path d="M48 25 C42 36 30 44 32 53 C34 66 62 66 64 53 C66 44 54 36 48 25 Z" fill="currentColor"/></g>\n    <circle class="vva-acorde-bell-clapper" cx="48" cy="93" r="5"/>\n  </svg>',
  ],
  "weights": [
    '<svg class="vva-lastro-weight" viewBox="0 0 70 78" aria-hidden="true">\n    <path d="M27 15 V11 A8 8 0 0 1 43 11 V15"/>\n    <path d="M16 17 Q35 11 54 17 L58 67 Q35 73 12 67 Z"/>\n    <text x="35" y="46" class="vva-lastro-weight-value" text-anchor="middle">1</text>\n    <text x="35" y="61" class="vva-lastro-weight-code" text-anchor="middle">E1</text>\n  </svg>',
    '<svg class="vva-lastro-weight" viewBox="0 0 70 78" aria-hidden="true">\n    <path d="M27 15 V11 A8 8 0 0 1 43 11 V15"/>\n    <path d="M16 17 Q35 11 54 17 L58 67 Q35 73 12 67 Z"/>\n    <text x="35" y="46" class="vva-lastro-weight-value" text-anchor="middle">2</text>\n    <text x="35" y="61" class="vva-lastro-weight-code" text-anchor="middle">E2</text>\n  </svg>',
    '<svg class="vva-lastro-weight" viewBox="0 0 70 78" aria-hidden="true">\n    <path d="M27 15 V11 A8 8 0 0 1 43 11 V15"/>\n    <path d="M16 17 Q35 11 54 17 L58 67 Q35 73 12 67 Z"/>\n    <text x="35" y="46" class="vva-lastro-weight-value" text-anchor="middle">7</text>\n    <text x="35" y="61" class="vva-lastro-weight-code" text-anchor="middle">E7</text>\n  </svg>',
    '<svg class="vva-lastro-weight" viewBox="0 0 70 78" aria-hidden="true">\n    <path d="M27 15 V11 A8 8 0 0 1 43 11 V15"/>\n    <path d="M16 17 Q35 11 54 17 L58 67 Q35 73 12 67 Z"/>\n    <text x="35" y="46" class="vva-lastro-weight-value" text-anchor="middle">2</text>\n    <text x="35" y="61" class="vva-lastro-weight-code" text-anchor="middle">D2</text>\n  </svg>',
    '<svg class="vva-lastro-weight" viewBox="0 0 70 78" aria-hidden="true">\n    <path d="M27 15 V11 A8 8 0 0 1 43 11 V15"/>\n    <path d="M16 17 Q35 11 54 17 L58 67 Q35 73 12 67 Z"/>\n    <text x="35" y="46" class="vva-lastro-weight-value" text-anchor="middle">3</text>\n    <text x="35" y="61" class="vva-lastro-weight-code" text-anchor="middle">D3</text>\n  </svg>',
    '<svg class="vva-lastro-weight" viewBox="0 0 70 78" aria-hidden="true">\n    <path d="M27 15 V11 A8 8 0 0 1 43 11 V15"/>\n    <path d="M16 17 Q35 11 54 17 L58 67 Q35 73 12 67 Z"/>\n    <text x="35" y="46" class="vva-lastro-weight-value" text-anchor="middle">5</text>\n    <text x="35" y="61" class="vva-lastro-weight-code" text-anchor="middle">D5</text>\n  </svg>',
  ],
  "flower":
    '<svg class="vva-b-flower" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 35v9M24 39Q10 39 13 31Q21 30 24 39M24 34Q36 34 35 27Q26 26 24 34" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M24 11C14-2 7 10 13 17C-1 18 5 32 16 29C17 42 31 42 32 29C45 32 48 17 35 17C42 7 29-1 24 11Z" fill="currentColor"/><circle cx="24" cy="23" r="6" fill="#fff7d9"/></svg>',
  "sprout":
    '<svg class="vva-b-sprout" viewBox="0 0 48 40" aria-hidden="true"><path d="M24 34V18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M24 24C11 25 8 17 9 10C19 9 26 15 24 24ZM24 18C23 8 31 4 40 5C41 14 32 20 24 18Z" fill="currentColor"/><path d="M17 35Q24 30 31 35" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
  "boat":
    '<svg class="vva-vazante-hull" viewBox="0 0 100 100" focusable="false">\n      <ellipse cx="50" cy="91" rx="39" ry="6" class="vva-vazante-boat-shadow"/>\n      <path d="M50 6C75 10 94 28 94 51C94 74 75 90 50 96C25 90 6 74 6 51C6 28 25 10 50 6Z" class="vva-vazante-boat-body"/>\n      <ellipse cx="50" cy="48" rx="33" ry="31" class="vva-vazante-cockpit"/>\n      <path d="M17 69Q50 89 83 69" class="vva-vazante-bow"/>\n      <circle cx="50" cy="7" r="3.2" class="vva-vazante-tie"/><circle cx="93" cy="51" r="3.2" class="vva-vazante-tie"/><circle cx="50" cy="94" r="3.2" class="vva-vazante-tie"/><circle cx="7" cy="51" r="3.2" class="vva-vazante-tie"/>\n    </svg>',
};
export const C = {
  paper: "#f4eddd",
  card: "#fffaf0",
  ink: "#30412f",
  green: "#39654c",
  blue: "#244b63",
  gold: "#cca034",
  line: "#c4c8b4",
  muted: "#69715c",
  pale: "#e5e9d9",
  amber: "#b99b46",
};
export const VERSUS_VICTORY_IDS = Object.freeze([
  "desvio",
  "broto",
  "cerco",
  "enlace",
  "vazante",
  "mosaico",
  "quinhao",
  "estalo",
  "dobra",
  "acorde",
  "lastro",
]);

export const clamp = (n) => Math.max(0, Math.min(1, n));
const ease = (n) => 1 - (1 - clamp(n)) ** 3;
const esc = (s) => String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;");
const txt = (x, y, s, size = 20, weight = 400, fill = C.ink, anchor = "start") =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${esc(s)}</text>`;
const rect = (x, y, w, h, fill = C.card, r = 18, stroke = C.line, sw = 1) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const line = (d, color = C.ink, width = 4, extra = "") =>
  `<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const circ = (x, y, r, color) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
const mark = (owner, x, y, s = 11, color = null) =>
  owner === 0
    ? circ(x, y, s, color || C.green)
    : `<path d="M${x} ${y - s * 1.2}l${s * 1.2} ${s * 1.2}-${s * 1.2} ${s * 1.2}-${s * 1.2}-${s * 1.2}Z" fill="${color || C.amber}"/>`;
const img = (name, x, y, w, h = w) =>
  versusFrontIcon(name).replace("<svg ", `<svg x="${x}" y="${y}" width="${w}" height="${h}" `);
const quarter = (x, y, s, color, rot = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${rot} ${s / 2} ${s / 2})"><path d="M0 0H${s}A${s} ${s} 0 0 1 0 ${s}Z" fill="${color}"/></g>`;
const badgeTiles = (x, y, s = 19) =>
  [C.blue, C.gold, C.green, C.gold]
    .map((c, i) =>
      quarter(x + (i % 2) * (s + 3), y + Math.floor(i / 2) * (s + 3), s, c, i % 2 ? 180 : 0),
    )
    .join("");
const raw = (s, x, y, w, h = w, color = C.green) =>
  s.replace("<svg ", `<svg x="${x}" y="${y}" width="${w}" height="${h}" color="${color}" `);
const group = (s, x = 0, y = 0, rot = 0, cx = 150, cy = 100, opacity = 1) =>
  `<g opacity="${opacity}" transform="translate(${x} ${y}) rotate(${rot} ${cx} ${cy})">${s}</g>`;
function pop(s, t, delay = 0, reduced = false) {
  const e = reduced ? 1 : ease((t - delay) / 0.4);
  return group(s, 0, 8 * (1 - e), 0, 0, 0, e);
}
function deco(t, reduced = false, draw = false) {
  let s = "";
  for (let i = 0; i < 4; i++) {
    const e = reduced ? 1 : ease((t - 0.05 * i) / 0.4),
      x = [20, 252, 25, 248][i],
      y = [19, 25, 163, 165][i];
    s += group(
      quarter(x, y, 23, [C.blue, C.gold, C.green, C.gold][i], i % 2 ? 180 : 0),
      (i % 2 ? 1 : -1) * 10 * (1 - e),
      8 * (1 - e),
      0,
      0,
      0,
      e * 0.8,
    );
  }
  if (!reduced && !draw && t > 0.25 && t < 1.1) {
    const p = clamp((t - 0.25) / 0.85);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.4;
      s += circ(
        150 + Math.cos(a) * (100 + 10 * p),
        100 + Math.sin(a) * (78 + 10 * p),
        2.5 * (1 - p),
        i % 2 ? C.gold : C.green,
      );
    }
  }
  return s;
}
export function versusVictoryMotif(
  id,
  t = 2,
  owner = 0,
  reduced = false,
  draw = false,
  mascot = null,
) {
  if (reduced) t = 2;
  const color = draw ? C.blue : owner === 0 ? C.green : C.amber;
  const p = reduced ? 1 : ease(t / 0.7);
  const final = t > 1.2 || reduced;
  let s = "";
  const teamMark = (x, y, size, c) =>
    draw
      ? mark(0, x - 8, y, Math.min(size, 5)) + mark(1, x + 8, y, Math.min(size, 5))
      : mark(owner, x, y, size, c);
  if (id === "desvio") {
    const positions = [
      [61, 41],
      [151, 41],
      [61, 113],
      [151, 113],
    ];
    positions.forEach(([x, y], i) => {
      const e = reduced ? 1 : ease((t - i * 0.09) / 0.35);
      const active = i === 3;
      s += group(
        rect(
          x,
          y,
          78,
          61,
          active ? (owner === 0 ? "#dce8cf" : "#f2e3ad") : C.card,
          10,
          active ? color : C.line,
          active ? 2 : 1,
        ) + txt(x + 39, y + 42, i % 2 ? "↕" : "↔", 37, 700, active ? color : C.blue, "middle"),
        0,
        7 * (1 - e),
        0,
        0,
        0,
        e,
      );
    });
    s += pop(teamMark(250, 145, 11), t, 0.45, reduced);
  }
  if (id === "broto") {
    s +=
      line("M78 103H221", C.blue, 4, `stroke-dasharray="${143 * ease(t / 0.35)} 144"`) +
      line(
        "M150 162V30",
        C.gold,
        4,
        `stroke-dasharray="${132 * (reduced ? 1 : ease((t - 0.2) / 0.35))} 133"`,
      );
    const e = reduced ? 1 : ease((t - 0.35) / 0.55);
    s += group(raw(A.flower, 93, 33, 114, 126, color), 0, 0, 0, 150, 100, e);
    s += group(raw(A.sprout, 108, 68, 84, 85, color), 0, 0, 0, 150, 100, 1 - e);
    s +=
      circ(78, 103, 5, C.blue) +
      circ(221, 103, 5, C.blue) +
      circ(150, 162, 5, C.gold) +
      circ(150, 30, 5, C.gold);
  }
  if (id === "cerco") {
    s += rect(59, 56, 180, 90, "#e5e9d9", 9, C.line) + line("M149 56V146", C.line, 2);
    const e = reduced ? 1 : ease(t / 0.55);
    s += group(
      rect(67, 66, 73, 70, "#b8b5a4", 7, "#8e907e", 2) +
        line("M77 88H130M77 110H130M88 76V125M118 76V125", "#e8e6d9", 3),
      0,
      0,
      0,
      0,
      0,
      clamp((t - 0.2) / 0.3),
    );
    s +=
      rect(68 + 90 * e, 65, 71, 71, owner === 0 ? "#d9e3c9" : "#eee0af", 12, color, 3) +
      img(mascot || (owner === 0 ? "capivara" : "onca"), 73 + 90 * e, 69, 61, 61) +
      teamMark(104 + 90 * e, 146, 9);
  }
  if (id === "enlace") {
    const pts = [
      [68, 136],
      [68, 73],
      [150, 73],
      [150, 136],
      [232, 136],
    ];
    const d = "M68 136V73H150V136H232";
    s += line(d, "#d6d8c3", 8);
    s += line(d, color, 6, `pathLength="100" stroke-dasharray="${100 * p} 101"`);
    pts.forEach(([x, y], i) => {
      const lit = reduced ? 1 : ease((t - i * 0.12) / 0.25);
      s +=
        circ(x, y, 10, C.card) +
        circ(x, y, 6, lit > 0.3 ? color : "#b8c0a6") +
        circ(x, y, 2.5, lit > 0.3 ? "#fff4c2" : C.card);
    });
    s += line("M43 52H234", C.blue, 2);
    s += pop(teamMark(232, 136, 8, "#fff4c2"), t, 0.65, reduced);
  }
  if (id === "vazante") {
    s +=
      line("M70 151Q90 144 110 151T150 151T190 151T230 151", C.blue, 3) +
      line("M84 163Q104 156 124 163T164 163T204 163", "#8da6a5", 2);
    const e = reduced ? 1 : ease(t / 0.65);
    let boat =
      raw(A.boat, 102, 34, 96, 116) +
      img(mascot || (owner === 0 ? "capivara" : "onca"), 124, 60, 52, 48) +
      teamMark(150, 135, 7);
    s += group(boat, 0, -12 * (1 - e));
    s += line("M83 179H217", C.gold, 6) + line("M92 174V184M208 174V184", C.ink, 3);
  }
  if (id === "mosaico") {
    const orientations = draw ? [0, 0, 0, 0] : owner === 0 ? [2, 1, 0, 0] : [0, 0, 2, 2];
    [
      [79, 30],
      [151, 30],
      [79, 102],
      [151, 102],
    ].forEach(([x, y], i) => {
      const e = reduced ? 1 : ease((t - i * 0.07) / 0.45);
      s += group(
        raw(A.tiles[orientations[i]], x, y, 70),
        (i % 2 ? 1 : -1) * 10 * (1 - e),
        (i > 1 ? 1 : -1) * 10 * (1 - e),
        0,
        0,
        0,
        e,
      );
    });
    if (draw) {
      s += pop(
        rect(137, 89, 26, 26, C.card, 5, C.line) + txt(150, 108, "=", 20, 700, C.muted, "middle"),
        t,
        0.5,
        reduced,
      );
    } else s += pop(circ(150, 101, 16, C.card) + teamMark(150, 101, 10), t, 0.5, reduced);
  }
  if (id === "quinhao") {
    [0, 1, 2].forEach((i) => {
      const e = reduced ? 1 : ease((t - i * 0.13) / 0.45);
      s += group(raw(A.fruits[i], 40 + 76 * i, 53, 74, 88), 0, 12 * (1 - e), 0, 0, 0, e);
    });
    s += line("M63 156Q150 183 237 156", C.gold, 4) + pop(teamMark(150, 172, 7), t, 0.65, reduced);
  }
  if (id === "estalo") {
    [0, 1, 2].forEach((i) => {
      const e = reduced ? 1 : ease((t - i * 0.16) / 0.34);
      s +=
        group(raw(A.pods[owner], 38 + 77 * i, 62, 72), 0, 0, 0, 0, 0, 1 - e) +
        group(raw(A.pods[2], 38 + 77 * i, 62, 72), 0, 0, 0, 0, 0, e);
    });
    s += line(
      "M67 151H228",
      C.blue,
      3,
      `pathLength="100" stroke-dasharray="${100 * (reduced ? 1 : ease(t / 0.65))} 101"`,
    );
    s += pop(teamMark(228, 151, 8), t, 0.62, reduced);
  }
  if (id === "dobra") {
    s +=
      rect(83, 42, 134, 128, "#e7dfc6", 3, C.blue, 2) +
      rect(89, 36, 128, 128, C.card, 3, C.blue, 2) +
      line("M153 36V164M89 100H217", C.line, 2) +
      quarter(91, 38, 60, C.green, 0) +
      quarter(155, 102, 60, C.gold, 180) +
      mark(0, 185, 68, 8) +
      mark(1, 121, 132, 8);
    const e = reduced ? 1 : ease(t / 0.7);
    s += `<g transform="translate(89 36) scale(${1 - e * 0.98} 1)"><path d="M0 0H64V128H0Z" fill="#c7d2bc" stroke="${C.blue}" stroke-width="2"/><path d="M0 0L64 64L0 128Z" fill="${C.blue}" opacity=".85"/></g>`;
    s += pop(teamMark(232, 169, 7), t, 0.6, reduced);
  }
  if (id === "acorde") {
    const a = final ? 0 : Math.sin(clamp(t / 0.85) * Math.PI * 2) * 7 * (1 - clamp(t / 0.85));
    s += line("M69 30H232", C.gold, 5);
    [0, 1].forEach((i) => {
      s += group(
        raw(A.bells[0], 72 + i * 86, 35, 78, 108, color),
        0,
        0,
        i === 0 ? a : -a,
        111 + i * 86,
        44,
      );
    });
    s += pop(line("M106 159Q150 175 198 159", color, 4) + teamMark(152, 172, 7), t, 0.55, reduced);
  }
  if (id === "lastro") {
    const e = reduced ? 1 : ease(t / 0.6);
    s +=
      line("M51 104H144M159 153H253", C.blue, 5) +
      line(
        "M54 97V111M83 97V111M112 97V111M141 97V111M162 146V160M191 146V160M220 146V160M249 146V160",
        C.gold,
        3,
      ) +
      line("M151 45V165", C.line, 2);
    s += raw(A.weights[0], 91 - 29 * e, 40, 46, 62);
    s += raw(A.weights[3], 169, 89, 46, 62);
    s += pop(teamMark(151, 180, 7), t, 0.55, reduced);
  }
  return `<svg class="vv-art" viewBox="0 0 300 200" aria-hidden="true" focusable="false">${deco(t, reduced, draw) + s}</svg>`;
}
