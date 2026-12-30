// Apresentação das casas, conexões e apoios. O controlador mantém regras, histórico e eventos.
import { boardCornerClasses } from "./board-corners.mjs";
import { protectedPrumoCells } from "./direct-actions.mjs";
import { PACTO_ERROR_FADE } from "./pacto-feedback.mjs";
import {
  eloCellClue,
  eloRegionDescription,
  eloRegionName,
  eloOverlayClues,
} from "./elo-presentation.mjs";
import { eloEdges } from "./geometry-games.mjs";
import { ICONS, NAMES, COLORS, esc, arrowSVG, coord } from "./collection-view-primitives.mjs";

export function collectionCellsMarkup({
  game,
  level,
  s,
  n,
  isSymbol,
  eloColors,
  labeledEloRegions,
  legal,
  legalLane,
  markBlocked,
  duelPreview,
  hoverCell,
  activeCell,
  highlight,
  errorsByCell,
  checkFadeByCell,
  pactoErrors,
  check,
  showCoordinates,
}) {
  let cells = "";
  for (let i = 0; i < n; i++) {
    let content = "",
      classes = [],
      fixed = false,
      color = "transparent",
      label = coord(i, level);
    if (isSymbol()) {
      const v = s.values[i];
      fixed = level.clues[i] >= 0;
      content =
        v < 0
          ? (s.candidates[i] || []).length
            ? `<span class="pencil">${s.candidates[i].map((x) => ICONS[x]).join(" ")}</span>`
            : `<span class="pencil"><span class="pacto-empty-mark" aria-hidden="true">·</span></span>`
          : `<span class="symbol symbol-${v}">${ICONS[v]}</span>`;
      label += v < 0 ? " vazia" : ` ${NAMES[v]}`;
    } else if (game === "elo") {
      const r = level.regions[i];
      color = eloColors[r];
      fixed = level.fixed?.[r] === i;
      const present = s.positions[r] === i;
      const clue = eloCellClue(level, i),
        regionClue = eloRegionDescription(level, r);
      const firstInRegion = !labeledEloRegions.has(r);
      if (firstInRegion) labeledEloRegions.add(r);
      content = `<span class="region-letter${firstInRegion ? " is-region-label" : ""}" aria-hidden="true">${eloRegionName(r)}</span>${clue.markup}${
        present
          ? `<span class="elo-token ${fixed ? "elo-token-fixed" : "elo-token-player"}" aria-hidden="true"></span>`
          : s.discarded.includes(i)
            ? '<span class="discarded">×</span>'
            : ""
      }`;
      if (clue.restricted) classes.push("elo-passage-cell");
      label += `, região ${eloRegionName(r)}${present ? ", peça" : ""}${regionClue ? `, ${regionClue}` : ""}${clue.description ? `, ${clue.description}` : ""}`;
      if (level.fixed?.[r] !== undefined) {
        classes.push("fixed-region");
        if (markBlocked) {
          classes.push("blocked-marked");
          content += '<span class="blocked-marker" aria-hidden="true"></span>';
        }
        label += `, região com peça fixa em ${coord(level.fixed[r], level)}`;
      } else if (!clue.restricted) label += ", toque para posicionar ou mover";
    } else if (game === "prumo") {
      const a = s.assignments[i];
      color = "#fffefa";
      content =
        a < 0 ? "" : `<span class="assignment-letter">${String.fromCharCode(65 + a)}</span>`;
      label += a < 0 ? ", sem peça" : `, peça ${String.fromCharCode(65 + a)}`;
    } else {
      const available = Boolean(s.available & (1 << i));
      content = available
        ? `<span class="duel-arrow">${arrowSVG(level.arrows[i])}</span>`
        : '<span class="desvio-used" aria-hidden="true">—<small>usada</small></span>';
      classes.push(
        available ? "available" : "consumed",
        legal.includes(i) ? "legal" : "unavailable",
      );
      if (
        legal.includes(i) &&
        legalLane?.axis === "row" &&
        Math.floor(i / level.cols) === legalLane.index
      )
        classes.push("desvio-legal-row");
      if (legal.includes(i) && legalLane?.axis === "col" && i % level.cols === legalLane.index)
        classes.push("desvio-legal-col");
      if (duelPreview === i) {
        classes.push("preview");
        content += '<span class="desvio-selection-mark" aria-hidden="true">✓</span>';
        label += ", selecionada";
      }
      const destination = duelPreview >= 0 ? duelPreview : hoverCell;
      if (
        destination >= 0 &&
        i !== destination &&
        ((level.arrows[destination] === "H" &&
          Math.floor(i / level.cols) === Math.floor(destination / level.cols)) ||
          (level.arrows[destination] === "V" && i % level.cols === destination % level.cols))
      )
        classes.push("next-region");
      label += available
        ? `, ${level.arrows[i] === "H" ? "horizontal" : "vertical"}${legal.includes(i) ? ", disponível no destino" : ", fora do destino"}`
        : ", consumida";
    }
    if (game === "prumo" && protectedPrumoCells(level).has(i)) {
      fixed = true;
      classes.push("protected-support");
    }
    if (i === activeCell) classes.push("active-cell");
    if (fixed) {
      classes.push("fixed");
      content += '<span class="fixed-dot" aria-hidden="true">•</span>';
      label += ", pista fixa";
    }
    if (highlight.includes(i)) classes.push("hint-cell");
    if (errorsByCell.has(i)) {
      classes.push("cell-conflict");
      if (pactoErrors && pactoErrors.fadeByCell.get(i) < PACTO_ERROR_FADE)
        classes.push("pacto-conflict-enter");
      if (checkFadeByCell.get(i) < PACTO_ERROR_FADE) classes.push("manual-check-enter");
      label +=
        (check?.cells.includes(i) ? ", aviso: " : ", conflito: ") +
        [...new Set(errorsByCell.get(i))].join(" ");
    }
    let borders = "";
    if (game === "elo" || game === "prumo") {
      const a = game === "elo" ? level.regions : s.assignments,
        v = a[i],
        r = (i / level.cols) | 0,
        c = i % level.cols;
      const topBoundary = r === 0 || a[i - level.cols] !== v;
      const leftBoundary = c === 0 || a[i - 1] !== v;
      if (game === "elo") {
        if (topBoundary) classes.push("elo-region-top");
        if (leftBoundary) classes.push("elo-region-left");
        if (r === level.rows - 1) classes.push("elo-region-bottom");
        if (c === level.cols - 1) classes.push("elo-region-right");
      } else {
        borders = `border-top-width:${topBoundary ? 3 : 1}px;border-left-width:${leftBoundary ? 3 : 1}px;border-bottom-width:${r === level.rows - 1 ? 3 : 1}px;border-right-width:${c === level.cols - 1 ? 3 : 1}px;`;
      }
    }
    if (game === "prumo") {
      const row = Math.floor(i / level.cols),
        col = i % level.cols;
      const assignments = s.assignments,
        piece = assignments[i];
      const edges = [
        ["top", row > 0 ? i - level.cols : -1],
        ["left", col > 0 ? i - 1 : -1],
        ["bottom", row + 1 < level.rows ? i + level.cols : -1],
        ["right", col + 1 < level.cols ? i + 1 : -1],
      ];
      // A cor pertence ao apoio e ao perímetro, não às casas preenchidas.
      if (piece >= 0) {
        const tone = COLORS[piece % COLORS.length];
        borders += edges
          .filter(([, neighbor]) => neighbor < 0 || assignments[neighbor] !== piece)
          .map(([side]) => `border-${side}:2px solid color-mix(in srgb,${tone},#344d40 55%);`)
          .join("");
      }
    }
    if (game === "pacto" || game === "desvio")
      classes.push(...boardCornerClasses(i, level.rows, level.cols).split(" ").filter(Boolean));
    cells += `<button data-cell="${i}" class="grid-cell ${classes.join(" ")}" style="background:${color};${borders}${checkFadeByCell.has(i) ? `--pacto-fade-offset:-${checkFadeByCell.get(i)}ms;` : ""}${pactoErrors?.fadeByCell.has(i) ? `--pacto-fade-offset:-${pactoErrors.fadeByCell.get(i)}ms;` : ""}" aria-label="${esc(label)}"${game === "desvio" ? ` aria-pressed="${duelPreview === i}"` : ""}${
      errorsByCell.has(i)
        ? ` aria-invalid="true" aria-describedby="${game === "prumo" ? "c-check-status" : "c-live-errors c-check-status"}"`
        : ""
    } title="${esc(label)}">${content}${showCoordinates ? `<span class="cell-coordinate">${coord(i, level)}</span>` : ""}</button>`;
  }
  return cells;
}

export function collectionOverlayMarkup({
  s,
  previousEloLinks = null,
  level,
  game,
  showCoordinates,
  selected,
}) {
  const w = level.cols * 100,
    h = level.rows * 100;
  let a =
    showCoordinates && game !== "elo"
      ? Array.from(
          { length: level.cols },
          (_, c) =>
            `<text x="${c * 100 + 50}" y="-13" text-anchor="middle" class="axis-label">C${c + 1}</text>`,
        ).join("") +
        Array.from(
          { length: level.rows },
          (_, r) =>
            `<text x="-10" y="${r * 100 + 56}" text-anchor="end" class="axis-label">L${r + 1}</text>`,
        ).join("")
      : "";
  const center = (i) => [(i % level.cols) * 100 + 50, Math.floor(i / level.cols) * 100 + 50];
  if (game === "elo")
    for (const [r, t] of eloEdges(level, s.positions)) {
      const p = center(s.positions[r]),
        q = center(s.positions[t]);
      const link = [s.positions[r], s.positions[t]].sort((a, b) => a - b).join("-");
      const enters = previousEloLinks && !previousEloLinks.has(link);
      a += `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" data-elo-link="${link}" class="elo-edge${enters ? " elo-edge-enter" : ""}"/>`;
    }
  if (game === "elo") a += eloOverlayClues(level);
  if (game === "pacto")
    for (let i = 0; i < s.values.length; i++)
      if (s.values[i] >= 0)
        for (const j of [i % level.cols < level.cols - 1 ? i + 1 : -1, i + level.cols])
          if (j >= 0 && j < s.values.length && s.values[i] === s.values[j]) {
            const p = center(i),
              q = center(j);
            a += `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" class="pair-edge"/>`;
          }
  if (game === "prumo")
    level.supports.forEach((p, i) => {
      const x = 50 + p.x2 * 50,
        y = 50 + p.y2 * 50;
      a +=
        `<g data-support="${i}" tabindex="0" role="button" aria-label="Selecionar apoio ${String.fromCharCode(65 + i)}" class="support-marker ${selected === i ? "selected-support" : ""}" style="--prumo-support:${COLORS[i % COLORS.length]}" transform="translate(${x} ${y})">` +
        `<circle r="19" fill="#fffefa" stroke="#344c3c" stroke-width="2"/>` +
        `<text text-anchor="middle" y="7" font-size="21" font-weight="700">${String.fromCharCode(65 + i)}</text>` +
        `</g>`;
    });
  return `<svg class="board-overlay" preserveAspectRatio="none" viewBox="0 0 ${w} ${h}" aria-label="Conexões e apoios">${a}</svg>`;
}

export function desvioPlayersMarkup(s, duelMode) {
  return [0, 1]
    .map((player) => {
      const active = s.winner === null && s.player === player;
      const label = `Jogador ${player + 1}${duelMode === "bot" && player === 1 ? " · computador" : ""}`;
      const detail =
        s.winner === player
          ? "Vencedor"
          : s.winner !== null
            ? "Partida encerrada"
            : active
              ? "Sua vez"
              : "Aguardando";
      return (
        `<section class="desvio-player desvio-player--${player}${active ? " is-current" : ""}" aria-label="${label}: ${detail}">` +
        `<span aria-hidden="true">${player === 0 ? "●" : "◆"}</span>` +
        `<div>` +
        `<strong>${label}</strong>` +
        `<small>${detail}</small>` +
        `</div>` +
        `</section>`
      );
    })
    .join("");
}
