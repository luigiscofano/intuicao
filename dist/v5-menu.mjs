// Identifica as famílias dos jogos sem alterar os controles nativos ou a ordem.
const groups = {
  intuicao: ["light", "cut"],
  logica: ["pacto", "sintonia", "repasse", "foz", "refugio", "renovo"],
  versus: ["desvio", "broto", "cerco", "mosaico", "quinhao", "estalo", "acorde"],
};
const names = {
  light: "Reflexos",
  cut: "Corte certo",
  pacto: "Pacto",
  sintonia: "Sintonia",
  repasse: "Repasse",
  foz: "Foz",
  refugio: "Refúgio",
  renovo: "Renovo",
  desvio: "Desvio",
  broto: "Broto",
  cerco: "Cerco",
  mosaico: "Mosaico",
  quinhao: "Quinhão",
  estalo: "Estalo",
  acorde: "Acorde",
};
const summaries = {
  light: "Luz e caminhos",
  cut: "Forma e proporção",
  pacto: "Pares e dedução",
  sintonia: "Movimentos juntos",
  repasse: "Ordem das peças",
  foz: "Percursos de água",
  refugio: "Regiões e marcos",
  renovo: "Semente, botão, folha",
  desvio: "Duelo de caminhos",
  broto: "Plante e floresça",
  cerco: "Bloqueie caminhos",
  mosaico: "Cantos e maiorias",
  quinhao: "Divida e escolha",
  estalo: "Reações em cadeia",
  acorde: "Pares de sinos",
};
function decorate() {
  const mascot = document.getElementById("catalog-mascots-open"),
    heading = document.querySelector("#main > .library-heading-row");
  if (mascot && heading && mascot.parentElement !== heading) {
    mascot.textContent = "Mascotes";
    mascot.setAttribute("aria-label", "Conheça os mascotes");
    heading.append(mascot);
  }
  const list = document.querySelector("#main>.games");
  if (!list) return;
  for (const card of list.querySelectorAll(":scope>button:not(.game-info-nav)")) {
    const id = Object.values(card.dataset).find((x) => Object.hasOwn(names, x));
    if (!id || card.dataset.v5Family) continue;
    const group = Object.keys(groups).find((g) => groups[g].includes(id));
    card.dataset.v5Family = group;
    const title = [...card.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim());
    if (!title) continue;
    title.textContent = names[id] + " ";
    const description = [...card.querySelectorAll(":scope>small")].find(
      (n) => !n.matches(".game-card-progress"),
    );
    if (description) description.textContent = summaries[id];
    if (group === "versus") {
      const mode = document.createElement("small");
      mode.className = "v5-duel-note";
      mode.textContent = "Partida em turnos";
      card.append(mode);
    }
  }
}
if (document.readyState === "loading")
  document.addEventListener("DOMContentLoaded", decorate, { once: true });
else decorate();
