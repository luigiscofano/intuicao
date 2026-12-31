// Formulários e orientações, sem gravação, listeners ou alterações na tentativa.
export const fmt = (n, d = 1) =>
  Number(n).toLocaleString("pt-BR", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });

export function cutControlGuide({ level: l, state, free, cutMode }) {
  const tabs = free
    ? ""
    : `<div class="cut-mode-tabs" role="tablist" aria-label="Modo de controle da curva">` +
      `<button id="cut-mode-basic" role="tab" aria-selected="${cutMode === "basic"}" aria-controls="cut-control-panel">Desafio básico</button>` +
      `<button id="cut-mode-advanced" role="tab" aria-selected="${cutMode === "advanced"}" aria-controls="cut-control-panel">Controles da curva</button>` +
      `</div>`;
  if (!free && cutMode === "basic")
    return (
      `${tabs}<div id="cut-control-panel" role="tabpanel" aria-labelledby="cut-mode-basic" class="cut-basic-panel">` +
      (`<strong>Uma direção, um movimento</strong>` +
        `<p>A seta indica o único eixo desta fase: ${l.basicDirection}°. Arraste a alça ou ajuste o deslocamento abaixo. A curva não gira neste modo.</p>${field("basicTravel", "Deslocamento na direção indicada", l.basicMin, l.basicMax, 0.1, state.basicTravel ?? l.initialTravel)}` +
        `<small>Trocar de aba guarda seu ajuste; voltar ao básico recupera a tentativa anterior.</small>` +
        `</div>`)
    );
  const entries = [
    ["move", "↔", "Mover curva", "Arraste o quadrado para mover livremente."],
    ["rotate", "↻", "Girar curva", "Arraste a alça dourada ao redor do centro."],
    ["offset", "↔", "Deslizar curva", "Arraste o círculo na direção das setas."],
  ];
  return (
    `${tabs}` +
    `<div id="cut-control-panel" role="tabpanel" ${free ? "" : 'aria-labelledby="cut-mode-advanced"'} class="cut-control-guide">` +
    `<strong>Controles da curva · exploração avançada</strong>${entries
      .map(
        ([kind, icon, label, detail]) =>
          `<div class="cut-guide-row"><span class="cut-guide-icon cut-guide-${kind}" aria-hidden="true">${icon}</span><span><b>${label}</b><small>${detail}</small></span></div>`,
      )
      .join("")}` +
    `<p>Tab seleciona uma alça; as setas ajustam. ${free ? "" : "Voltar ao básico restaura seu último ajuste nessa aba."}</p>` +
    `</div>`
  );
}

export const field = (key, label, min, max, step, value, unit = "", disabled = false) =>
  `<div class="field">` +
  `<header>` +
  `<label for="${key}">${label}</label>` +
  `<output id="${key}-out" for="${key}">${fmt(value, step < 0.1 ? 2 : 1)}${unit}</output>` +
  `</header>` +
  `<div class="precision">` +
  `<input id="${key}" data-bind="${key}" type="range" min="${min}" max="${max}" step="${step}" value="${value}" aria-label="${label}" ${disabled ? "disabled" : ""}>` +
  `<input id="${key}-number" data-bind="${key}" type="number" min="${min}" max="${max}" step="${step}" value="${value}" aria-label="${label} (valor)" ${disabled ? "disabled" : ""}>` +
  `</div>` +
  `</div>`;

export function originalEndlessMarkup(game, endlessRun, shapes) {
  const o = endlessRun.options;
  const checked = (v) => (v ? "checked" : "");
  return (
    `<div class="endless-banner"><strong>Modo Sem Parar · ${endlessRun.count} desafios concluídos</strong><span>Acertou? Um novo desafio aparece automaticamente.</span></div><p id="original-endless-storage"` +
    ` role="status" hidden>Não foi possível salvar neste navegador. Você pode continuar jogando, mas esta` +
    ` sessão pode não voltar após recarregar.</p><details><summary>Personalizar o Modo Sem Parar</summary>` +
    (`<form id="original-endless-form">` +
      `<div class="endless-options">${
        game === "light"
          ? `<label>Raios de luz<select id="endless-sources">${[1, 2, 3].map((n) => `<option value="${n}" ${o.sources === n ? "selected" : ""}>${n}</option>`).join("")}</select>` +
            `</label>` +
            `<label>Espelhos por raio<select id="endless-mirrors">${[1, 2, 3].map((n) => `<option value="${n}" ${o.mirrors === n ? "selected" : ""}>${n}</option>`).join("")}</select>` +
            `</label>` +
            `<label>` +
            `<input id="endless-walls" type="checkbox" ${checked(o.walls)}> Paredes</label>` +
            `<label>` +
            `<input id="endless-portals" type="checkbox" ${checked(o.portals)}> Portais</label>` +
            `<label>` +
            `<input id="endless-selective" type="checkbox" ${checked(o.selective)} ${o.portals ? "" : "disabled"}> Portais seletivos por cor (quando houver portais)</label>`
          : `<label>Forma<select id="endless-shape">` +
            `<option value="random">Aleatória</option>${shapes.map((n) => `<option ${o.shape === n ? "selected" : ""}>${n}</option>`).join("")}</select>` +
            `</label>` +
            `<label>` +
            `<input id="endless-curves" type="checkbox" ${checked(o.curves)}> Incluir curvas além de retas</label>` +
            `<label>` +
            `<input id="endless-holes" type="checkbox" ${checked(o.holes)}> Espaços vazios</label>`
      }</div>` +
      `<p>As opções só mudam o Modo Sem Parar. Aplicar gera um novo desafio; reiniciar mantém o mesmo.</p>`) +
    `<div class="endless-actions"><button type="submit" class="primary">Aplicar e gerar desafio</button><button` +
    ` type="button" id="original-endless-new">Gerar outro desafio</button></div></form></details>`
  );
}

export function originalImportMarkup() {
  return (
    "<summary>Adicionar seu próprio nível em JSON</summary>" +
    "<p>Importe um arquivo ou cole os dados abaixo. Tudo é verificado e salvo somente neste navegador, sem upload. Limite: 200.000 bytes. Os 20 níveis próprios mais recentes guardam seus ajustes: reimporte os mesmos dados para retomá-los. Fases próprias não alteram a campanha.</p>" +
    '<div class="collection-toolbar">' +
    '<label class="file-button">Importar fase JSON<input id="original-json-file" type="file" accept="application/json,.json">' +
    "</label>" +
    '<button id="original-json-example" type="button">Usar exemplo</button>' +
    '<button id="original-json-download" type="button">Baixar exemplo JSON</button>' +
    "</div>" +
    "<details>" +
    "<summary>Formato e limites do JSON</summary>" +
    '<p id="original-json-help">' +
    "</p>" +
    "</details>" +
    '<label for="original-json-text">Dados da fase</label>' +
    '<textarea id="original-json-text" rows="12" spellcheck="false" placeholder="Cole o JSON do seu nível aqui">' +
    "</textarea>" +
    '<button id="original-json-play" class="primary" type="button">Verificar e jogar fase JSON</button>' +
    '<p id="original-json-status" role="status" aria-live="polite">' +
    "</p>"
  );
}
