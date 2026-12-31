// Apresentação de entrada aprovada; preserva título e controles nativos.
// O pictograma linear clássico fica à esquerda, nunca a ilustração à direita.
import { GAME_NAV_ICONS } from "./game-nav-icons.mjs";
const labels = {
  light: ["Reflexos", "Intuição", "Conduza os raios de luz aos alvos."],
  cut: ["Corte certo", "Intuição", "Ajuste o corte à proporção pedida."],
  pacto: ["Pacto", "Raciocínio lógico", "Forme duplas e respeite a quantidade de símbolos."],
  sintonia: [
    "Sintonia",
    "Raciocínio lógico",
    "Leve os animais aos seus destinos com comandos em conjunto.",
  ],
  repasse: [
    "Repasse",
    "Raciocínio lógico",
    "Retire as peças na ordem certa para alcançar as metas.",
  ],
  foz: ["Foz", "Raciocínio lógico", "Oriente os canais até a foz."],
  refugio: ["Refúgio", "Raciocínio lógico", "Organize os refúgios respeitando as pistas."],
  renovo: ["Renovo", "Raciocínio lógico", "Ligue sementes, botões e folhas sem cruzar os traços."],
  desvio: ["Desvio", "Versus", "Planeje seus movimentos e limite as escolhas do adversário."],
  broto: ["Broto", "Versus", "Escolha onde plantar e faça seus brotos florescerem."],
  cerco: ["Cerco", "Versus", "Feche caminhos e mantenha seus movimentos disponíveis."],
  mosaico: ["Mosaico", "Versus", "Combine os azulejos para marcar selos."],
  quinhao: ["Quinhão", "Versus", "Ofereça cestos e combine os frutos."],
  estalo: ["Estalo", "Versus", "Abra as vagens em reações em cadeia."],
  acorde: ["Acorde", "Versus", "Colete sinos e forme combinações de símbolos."],
};
const selector =
  "#selection-title,#collection-title,#s-selection-title,#r-selection-title,#lg-selection-title,#b-selection-title,#ce-selection-title,#nv-selection-title";
const main = document.getElementById("main");
let pending = false;
function text(el, value) {
  if (el.textContent !== value) el.textContent = value;
}
function classicIcon(doc, game, native) {
  const svg = native || doc.createElementNS("http://www.w3.org/2000/svg", "svg");
  for (const [key, value] of Object.entries({
    viewBox: "0 0 32 32",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "1.7",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "aria-hidden": "true",
    focusable: "false",
  }))
    svg.setAttribute(key, value);
  svg.classList.add("v11-classic-entry-mark");
  svg.dataset.iconGame = game;
  if (!native) svg.innerHTML = GAME_NAV_ICONS[game];
  return svg;
}
function decorate(root, game) {
  const meta = labels[game],
    title = root.querySelector(selector);
  if (!meta || !title || !Object.hasOwn(GAME_NAV_ICONS, game)) return;
  const doc = root.ownerDocument;
  let head = root.querySelector(":scope>.v10-entry-head");
  if (!head) {
    const old = title.closest(".logic-selection-heading,.nv-selection-heading");
    const oldCopy = title.nextElementSibling;
    const native = old?.querySelector(":scope > svg.nv-game-icon");
    if (old) old.classList.add("v10-old-intro");
    else if (oldCopy?.matches("p:not([id]):not([role])")) oldCopy.classList.add("v10-old-copy");
    for (const eyebrow of root.querySelectorAll(":scope>.eyebrow"))
      eyebrow.classList.add("v10-old-copy");
    head = doc.createElement("section");
    head.className = "v10-entry-head v11-classic-entry-heading";
    const copy = doc.createElement("div");
    copy.className = "v11-classic-entry-copy";
    copy.innerHTML =
      '<p class="v10-entry-family"></p><div class="v10-entry-title"></div><p class="v10-entry-mission"></p>';
    head.append(classicIcon(doc, game, native), copy);
    root.prepend(head);
    copy.querySelector(".v10-entry-title").append(title);
  }
  root.classList.add("v10-game-entry");
  root.dataset.v10Kind = meta[1] === "Versus" ? "duel" : "campaign";
  const name = title.firstChild;
  if (name?.nodeType === 3 && name.textContent.trim() !== meta[0]) name.textContent = meta[0];
  text(head.querySelector(".v10-entry-family"), meta[1]);
  text(head.querySelector(".v10-entry-mission"), meta[2]);
  const button = root.querySelector(".v5-rule-header");
  if (button) {
    text(button, "Como jogar");
    const panel = button.parentElement?.querySelector(".v5-rule-content");
    if (panel) {
      if (!panel.id) panel.id = "v10-help-" + game;
      button.setAttribute("aria-controls", panel.id);
    }
  }
}
function refresh() {
  pending = false;
  if (!main) return;
  const root = [...main.querySelectorAll(".level-screen")].find(
    (r) => !r.closest("[hidden]") && r.getClientRects().length,
  );
  const game = new URL(location.href).searchParams.get("game");
  document.body.classList.toggle("v10-entry", Boolean(root && labels[game]));
  if (root && labels[game]) decorate(root, game);
}
if (main) {
  const queue = () => {
    if (!pending) {
      pending = true;
      requestAnimationFrame(refresh);
    }
  };
  new MutationObserver(queue).observe(main, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["hidden"],
  });
  window.addEventListener("popstate", queue);
  queue();
}
