export const GAME = {
  id: "renovo",
  name: "RENOVO",
  description: "Una sementes, botões e folhas em trios com uma curva, sem cruzar as ligações.",
  rules: [
    "Ligue cada botão a uma semente e a uma folha. Use todas as peças uma única vez.",
    "As duas ligações de cada botão devem formar um ângulo reto. Cada trecho é horizontal ou vertical e termina na primeira peça encontrada naquela direção.",
    "As linhas não podem cruzar, se sobrepor nem atravessar outra peça. Só os dois trechos do mesmo trio se encontram, em seu botão.",
  ],
  instructions:
    "Arraste com o mouse ou dedo da semente ou folha até o botão; você pode virar e continuar até o outro extremo. Solte para confirmar. Repetir o traçado mantém os trechos existentes. Ou toque nas duas peças alinhadas para ligar. Toque diretamente numa linha para apagar só aquele trecho, ou toque de novo nas duas pontas. Enter ou Espaço selecionam peças e apagam a linha em foco. Escape cancela o gesto; tocar novamente na peça selecionada cancela a seleção.",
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
