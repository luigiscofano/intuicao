// Constrói apenas o SVG: gestão da tentativa, foco e eventos permanecem no controlador.
import { isFaunaShape, getFaunaGeometry } from "./cut-fauna-geometry.mjs";
import { lightAttemptFrame } from "./light-world.mjs";
import { worldRaysSVG, portalSVG, lightEndpointsSVG } from "./light-world-render.mjs";
import { clamp, segment, wallPolygon } from "./math.mjs";

const points = (p) => p.map((v) => `${v.x},${v.y}`).join(" ");
const line = (a, b, attrs = "") =>
  `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" ${attrs}/>`;
// Os símbolos descrevem ações, não apenas cores. O alvo transparente facilita o toque.
function cutHandle(id, x, y, label, detail, kind, angle = 0) {
  const rotation = kind === "rotate",
    move = kind === "move";
  const shell = move
    ? '<rect class="cut-grip-face" x="-17" y="-17" width="34" height="34" rx="10"/>'
    : '<circle class="cut-grip-face" r="17"/>';
  const glyph = rotation
    ? '<path d="M-7 3 A8 8 0 1 1 6 6 M-7 3 L-8-3 M-7 3 L-1 2"/>'
    : move
      ? '<path d="M-9 0 H9 M0-9 V9 M-9 0 L-6-3 M-9 0 L-6 3 M9 0 L6-3 M9 0 L6 3 M0-9 L-3-6 M0-9 L3-6 M0 9 L-3 6 M0 9 L3 6"/>'
      : `<path transform="rotate(${angle})" d="M-9 0 H9 M-9 0 L-5-4 M-9 0 L-5 4 M9 0 L5-4 M9 0 L5 4"/>`;
  const tooltipX = Math.max(-x + 8, Math.min(-54, 800 - x - 116)),
    tooltipY = y < 62 ? 29 : -47;
  return (
    `<g data-item="${id}" class="handle cut-grip cut-grip-${kind}" tabindex="0" role="button" aria-label="${label}. ${detail}" transform="translate(${x} ${y})">` +
    `<title>${label} · ${detail}</title>` +
    `<circle class="cut-grip-hit" r="24"/>${shell}` +
    `<g class="cut-grip-icon">${glyph}</g>` +
    `<g class="cut-grip-tip" transform="translate(${tooltipX} ${tooltipY})" aria-hidden="true">` +
    `<rect width="108" height="23" rx="7"/>` +
    `<text x="54" y="15" text-anchor="middle">${label}</text>` +
    `</g>` +
    `</g>`
  );
}
function advancedCutHandles(c, p, state) {
  const clampPoint = (q) => ({
    x: clamp(q.x, 24, 776),
    y: clamp(q.y, 24, 408),
  });
  let positions = [
    clampPoint({ x: p.x + c.n.y * 80, y: p.y - c.n.x * 80 }),
    clampPoint({ x: state.centerX, y: state.centerY }),
    clampPoint({
      x: state.centerX - c.n.y * 80,
      y: state.centerY + c.n.x * 80,
    }),
  ];
  const crowded = positions.some((a, i) =>
    positions.some((b, j) => j > i && Math.hypot(a.x - b.x, a.y - b.y) < 48),
  );
  if (crowded)
    positions = [
      { x: 320, y: 40 },
      { x: 400, y: 40 },
      { x: 480, y: 40 },
    ];
  const [slide, move, rotate] = positions;
  return `${
    crowded
      ? '<text x="400" y="78" text-anchor="middle" font-size="11" fill="#686270">Alças reposicionadas para não se sobrepor</text>'
      : ""
  }${cutHandle(
    "cut",
    slide.x,
    slide.y,
    "Deslizar curva",
    "Arraste na direção das setas ou use as teclas de seta.",
    "offset",
    state.angle,
  )}${cutHandle("move-curve", move.x, move.y, "Mover curva", "Arraste para mover livremente ou use as teclas de seta.", "move")}${cutHandle("rotate-curve", rotate.x, rotate.y, "Girar curva", "Arraste ao redor do centro ou use as teclas de seta.", "rotate")}`;
}

// O relógio anima os portais sem modificar o estado do motor.
export function lightBoardMarkup({ state, r, phase, lightDistance, lightFired, selected }) {
  let svg = "";
  if (phase !== "editing") {
    const distance = phase === "animating" ? lightDistance : Infinity;
    svg += worldRaysSVG(lightAttemptFrame(r, distance), distance, true);
  }
  svg += portalSVG(state.portals ?? [], performance.now() / 1000);
  svg += lightEndpointsSVG(state, false, {
    firedSourceIndices: lightFired,
    busy: phase === "animating",
    complete: phase === "result",
  });
  state.objects
    .map((o, i) => ({ o, i }))
    .sort((a, b) => (a.o.type === "wall" ? 0 : 1) - (b.o.type === "wall" ? 0 : 1))
    .forEach(({ o, i }) => {
      const s = segment(o);
      // A alça fica sobre o vidro, na posição confortável anterior; a superfície usa o comprimento inteiro.
      const grip = o.type === "mirror" ? segment({ ...o, length: Math.min(o.length, 104) }).b : s.b;
      if (o.type === "wall") {
        svg += `<g aria-label="Parede sólida"><polygon points="${points(wallPolygon(o))}" class="light-wall-body"/><path d="M${s.a.x},${s.a.y} L${s.b.x},${s.b.y}" class="light-wall-inset"/></g>`;
        return;
      }
      svg +=
        `<g data-item="${i}" tabindex="0" role="button" class="handle" aria-label="Espelho ${i + 1}, ${o.angle} graus">${line(s.a, s.b, 'stroke="transparent" stroke-width="30"')}${line(s.a, s.b, 'class="mirror-frame"')}${line(s.a, s.b, 'class="mirror-glass"')}${line(s.a, s.b, 'stroke="#ffffff" stroke-width="1" stroke-dasharray="18 9"')}` +
        `<circle cx="${o.x}" cy="${o.y}" r="${selected === i ? 6 : 3}" fill="${selected === i ? "#c76b42" : "#fffefa"}"/>` +
        `<text x="${o.x + 10}" y="${o.y - 10}" font-size="11">${i + 1}</text>` +
        `<circle data-rotate="${i}" cx="${grip.x}" cy="${grip.y}" r="14" fill="#fffefa" stroke="#c76b42" stroke-width="1.5"/>` +
        `<text x="${grip.x}" y="${grip.y + 4}" text-anchor="middle" pointer-events="none" font-size="14">↻</text>` +
        `</g>`;
    });
  return svg;
}

// A geometria já calculada é compartilhada com a avaliação; a vista não recalcula a solução.
export function cutBoardMarkup({ state, poly, c, p, free, cutMode, currentLevel, cutDirection }) {
  let svg = "";
  const holes = state.holes.map((r) => `<polygon points="${points(r)}" fill="black"/>`).join("");
  if (isFaunaShape(state.shape)) {
    const path = getFaunaGeometry(state.shape).path;
    svg +=
      `<defs>` +
      `<mask id="shape-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="800" height="460">` +
      `<rect width="800" height="460" fill="black"/>` +
      `<path d="${path}" fill="white" fill-rule="evenodd"/>` +
      `</mask>` +
      `<clipPath id="outer-clip">` +
      `<path d="${path}" clip-rule="evenodd"/>` +
      `</clipPath>` +
      `</defs>` +
      `<g mask="url(#shape-mask)">` +
      `<path data-shape="cut-region" d="${path}" fill="#e5e8df" fill-rule="evenodd"/>` +
      `<polygon points="${points(c.region)}" fill="#a89bc9"/>` +
      `</g>` +
      `<polyline points="${points(c.curve)}" fill="none" stroke="#584976" stroke-width="3" stroke-dasharray="9 6"/>`;
  } else {
    svg +=
      `<defs>` +
      `<mask id="shape-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="800" height="460">` +
      `<rect width="800" height="460" fill="black"/>` +
      `<polygon points="${points(poly)}" fill="white"/>${holes}</mask>` +
      `<clipPath id="outer-clip">` +
      `<polygon points="${points(poly)}"/>` +
      `</clipPath>` +
      `</defs>` +
      `<g mask="url(#shape-mask)">` +
      `<polygon data-shape="cut-region" points="${points(poly)}" fill="#e5e8df"/>` +
      `<polygon points="${points(c.region)}" fill="#a89bc9"/>` +
      `</g>` +
      `<polyline points="${points(c.curve)}" fill="none" stroke="#584976" stroke-width="3" stroke-dasharray="9 6"/>`;
  }
  if (!free && cutMode === "basic") {
    const d = cutDirection(),
      h = { x: clamp(p.x, 48, 752), y: clamp(p.y, 48, 398) };
    svg +=
      `<g class="cut-direction" aria-hidden="true">` +
      `<line x1="${h.x - d.x * 48}" y1="${h.y - d.y * 48}" x2="${h.x + d.x * 48}" y2="${h.y + d.y * 48}" stroke="#75618d" stroke-width="2" stroke-dasharray="3 5"/>` +
      `<path transform="translate(${h.x} ${h.y}) rotate(${currentLevel().basicDirection})" d="M-48 0 l8-5 m-8 5 l8 5 M48 0 l-8-5 m8 5 l-8 5" fill="none" stroke="#75618d" stroke-width="2"/>` +
      `</g>${cutHandle(
        "basic-cut",
        h.x,
        h.y,
        "Mover no eixo",
        `Única direção liberada: ${currentLevel().basicDirection} graus. Arraste ou use as setas; Shift com setas ajusta em décimos.`,
        "offset",
        currentLevel().basicDirection,
      )}`;
  } else svg += advancedCutHandles(c, p, state);
  return svg;
}
