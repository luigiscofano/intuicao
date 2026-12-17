// A posição na lista pode mudar; a rota usa o mesmo ID estável do progresso.
export function getLightPhaseIndex(levels, id) {
  if (typeof id !== "string" || !id || id.length > 200) return -1;
  return levels.findIndex((level) => level.id === id);
}

export function lightPhaseHref(id, day = null) {
  const params = new URLSearchParams({ game: "light" });
  if (id) params.set("fase", id);
  if (id && day) params.set("dia", day);
  return `?${params}`;
}

// Recria o endereço público sem copiar filtros, âncoras ou dados da sessão.
export function lightPhaseShareUrl(location, id, day = null) {
  if (!location || !id) return null;
  return new URL(lightPhaseHref(id, day), new URL(".", location)).href;
}

export function setLightPhaseLocation(browser, id, push = false, day = null) {
  if (!browser?.location?.href || !browser.history) return;
  const url = new URL(browser.location.href);
  if (url.searchParams.get("game") !== "light") return;
  if (id) url.searchParams.set("fase", id);
  else url.searchParams.delete("fase");
  if (id && day) url.searchParams.set("dia", day);
  else url.searchParams.delete("dia");
  if (url.href !== browser.location.href)
    browser.history[push ? "pushState" : "replaceState"](null, "", url);
}
