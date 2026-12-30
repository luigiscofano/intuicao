import { neighborsFor } from "./engine.mjs";

const DIRECTION_STEPS = { up: [-1, 0], right: [0, 1], down: [1, 0], left: [0, -1] };

export const GAME = {
  id: "foz",
  name: "FOZ",
  description:
    "Oriente os canais para que cada rota alcance a mesma foz, respeitando as distâncias.",
  rules: [
    "Em cada ponto, exceto na foz 0, desenhe uma única seta para um vizinho ligado por canal.",
    "Seguindo as setas, todos os pontos devem chegar à foz; não pode haver ciclo. Caminhos podem se juntar.",
    "Um número indica quantos trechos a gota percorre daquele ponto até a foz. Conte os trechos, não os pontos.",
  ],
  instructions:
    "Toque no ponto repetidamente para alternar as setas pelos canais disponíveis. Depois da última direção, o ponto fica sem seta e o ciclo reinicia. A foz permanece fixa.",
};
export { CAMPAIGN } from "./campaign.mjs";
export {
  initialState,
  applyAction,
  checkState,
  isStateValid,
  solutionState,
  toolsForLevel,
} from "./engine.mjs";
export { renderBoard } from "./view.mjs";

// A interface só consulta esta explicação quando o motor já ignorou a ação.
export function describeIgnoredAction(level, { type, index, tool }) {
  if (type !== "cell") return "";
  if (index === level.root)
    return "A foz 0 é fixa e não recebe seta de saída. Escolha outro ponto.";
  if (!Object.hasOwn(DIRECTION_STEPS, tool)) return "";
  const [rowStep, colStep] = DIRECTION_STEPS[tool];
  const row = Math.floor(index / level.width) + rowStep;
  const col = (index % level.width) + colStep;
  const neighbor = row * level.width + col;
  if (col < 0 || col >= level.width || !neighborsFor(level, index).includes(neighbor)) {
    return "Não há canal nessa direção. Toque no ponto para alternar entre os canais disponíveis.";
  }
  return ""; // Reaplicar a mesma seta não é inválido e não precisa de aviso.
}
