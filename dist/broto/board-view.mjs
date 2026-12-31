// A prévia usa cópias das peças; desenhar a animação nunca modifica a partida confirmada.
import { sproutMarkup } from "./piece-art.mjs";
import { playerAvatar } from "../versus/player-identities.mjs";
import { previewBrotoMove } from "./engine.mjs";

export const names = ["Jogador 1", "Jogador 2"],
  symbols = ["●", "◆"];
export const coordinate = (cell, cols = 4) =>
  `Linha ${Math.floor(cell / cols) + 1}, coluna ${(cell % cols) + 1}`;
export const flower =
  '<svg class="b-flower" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 35v9M24 39Q10 39 13 31Q21 30 24 39M24 34Q36 34 35 27Q26 26 24 34" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M24 11C14-2 7 10 13 17C-1 18 5 32 16 29C17 42 31 42 32 29C45 32 48 17 35 17C42 7 29-1 24 11Z" fill="currentColor"/><circle cx="24" cy="23" r="6" fill="#fff7d9"/></svg>';
export function pieceMarkup(piece, { ghost = false, bloom = false } = {}) {
  return `<span class="b-piece b-owner-${piece.owner}${ghost ? " b-ghost" : ""}${bloom ? " b-flowering" : ""}" aria-hidden="true">${bloom ? flower : sproutMarkup(piece.owner)}<span class="b-owner-symbol">${symbols[piece.owner]}</span><span class="b-axes"><span class="${piece.h ? "received" : ""}">↔</span><span class="${piece.v ? "received" : ""}">↕</span></span></span>`;
}
function pieceLabel(piece) {
  return `${names[piece.owner]}, ${piece.owner === 0 ? "folhas largas" : "folhas pontudas"}. ${piece.h ? "Horizontal recebido" : "Falta horizontal"}; ${piece.v ? "vertical recebido" : "falta vertical"}.`;
}
export function avatar(player) {
  return playerAvatar("broto", player);
}

export function brotoTurnTitle(state) {
  return state.duelOver
    ? state.winner === "draw"
      ? "Empate no duelo."
      : `${names[state.winner]} venceu o duelo!`
    : state.roundOver
      ? `Rodada ${state.round} concluída.`
      : `Vez do ${names[state.player]} — escolha uma casa vazia.`;
}
export function previewText(events, owner) {
  const own = events.points[owner],
    other = events.points[1 - owner];
  if (own || other)
    return `Este plantio colhe ${own} ${own === 1 ? "flor sua" : "flores suas"} e ${other} do adversário.`;
  const fresh = events.receivers.filter((r) => !r.alreadyReceived),
    h = fresh.filter((r) => r.axis === "h").length,
    v = fresh.filter((r) => r.axis === "v").length;
  if (h || v)
    return `Este plantio marca ${[h ? `horizontal em ${h} ${h === 1 ? "broto" : "brotos"}` : "", v ? `vertical em ${v} ${v === 1 ? "broto" : "brotos"}` : ""].filter(Boolean).join(" e ")}.`;
  return events.receivers.length
    ? "Os eixos atingidos já estavam marcados. Não há colheita."
    : "Este plantio não encontra outros brotos nas quatro direções.";
}

export function prepareBrotoBoard(state, animation, selected) {
  let pieces = state.board,
    events = null,
    phase = 0,
    isPreview = false;
  if (animation) {
    pieces = structuredClone(animation.before.board);
    pieces[animation.events.planted.cell] = {
      owner: animation.events.planted.owner,
      h: false,
      v: false,
    };
    events = animation.events;
    phase = animation.phase;
    if (phase >= 1) for (const r of events.receivers) pieces[r.cell][r.axis] = true;
  } else if (selected >= 0 && !state.roundOver) {
    events = previewBrotoMove(state, selected).events;
    pieces = structuredClone(state.board);
    pieces[selected] = { owner: state.player, h: false, v: false };
    for (const receiver of events.receivers) pieces[receiver.cell][receiver.axis] = true;
    isPreview = true;
  }
  const receiverCells = new Set(events?.receivers.map((r) => r.cell) || []),
    bloomCells = new Set(events?.blooms.map((r) => r.cell) || []);
  return { pieces, events, phase, isPreview, receiverCells, bloomCells };
}

export function brotoBoardMarkup({
  state,
  animation,
  selected,
  focusCell,
  map,
  pieces,
  events,
  phase,
  isPreview,
  receiverCells,
  bloomCells,
}) {
  return (
    pieces
      .map((piece, cell) => {
        if (piece === "outside") return '<span class="b-outside" aria-hidden="true"></span>';
        if (piece === "wall")
          return `<span class="b-wall" role="img" aria-label="${coordinate(cell, map.cols)}. Parede natural: interrompe estímulos."></span>`;
        const logical = state.board[cell],
          occupied = !!logical,
          ghost = isPreview && selected === cell,
          bloom = bloomCells.has(cell) && (isPreview || phase >= 2);
        return `<button type="button" data-b-cell="${cell}" class="b-cell${selected === cell ? " b-selected" : ""}${receiverCells.has(cell) ? " b-receiver" : ""}${bloom ? " b-will-bloom" : ""}" aria-label="${coordinate(cell, map.cols)}. ${logical ? pieceLabel(logical) : "Casa vazia."}${ghost ? " Prévia selecionada. Ative novamente para plantar." : ""}${bloom ? (isPreview ? " Floresceria neste plantio." : " Floresceu neste plantio.") : ""}" aria-disabled="${occupied || state.roundOver || !!animation}" tabindex="${cell === focusCell ? 0 : -1}">${piece ? pieceMarkup(piece, { ghost, bloom }) : '<span class="b-empty" aria-hidden="true">·</span>'}${bloom ? '<span class="b-bloom-marker" aria-hidden="true">✿</span>' : ""}</button>`;
      })
      .join("") +
    (events
      ? `<svg class="b-rays${isPreview ? " b-preview-rays" : ` b-phase-${phase}`}" viewBox="0 0 ${map.cols * 100} ${map.rows * 100}" preserveAspectRatio="none" aria-hidden="true">${events.receivers.map((r) => `<line x1="${(r.from % map.cols) * 100 + 50}" y1="${Math.floor(r.from / map.cols) * 100 + 50}" x2="${(r.to % map.cols) * 100 + 50}" y2="${Math.floor(r.to / map.cols) * 100 + 50}"/>`).join("")}</svg>`
      : "")
  );
}
