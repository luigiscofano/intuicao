// Busca de solução geométrica fora da execução principal da interface.
import { solveGeometry } from "./geometry-games.mjs";
// O Worker descartável mantém a enumeração exata de PRUMO fora da interface.
// O controlador o encerra após 1200 ms ou quando o tabuleiro muda.
self.onmessage = ({ data: { level, state } }) => {
  try {
    const result = solveGeometry(level, state, 1, {
      maxMs: 900,
      maxNodes: 30000,
      maxOperations: 250000,
    });
    self.postMessage({ count: result.count, exhaustive: result.exhaustive });
  } catch {
    self.postMessage({ count: 0, exhaustive: false });
  }
};
