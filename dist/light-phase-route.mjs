// A posição na lista pode mudar; a rota usa o mesmo ID estável do progresso.
export function getLightPhaseIndex(levels, id) {
  if (typeof id !== "string" || !id || id.length > 200) return -1;
  return levels.findIndex((level) => level.id === id);
}

export function lightPhaseHref(id) {
  const params = new URLSearchParams({ game: "light" });
  if (id) params.set("fase", id);
  return `?${params}`;
}

export function setLightPhaseLocation(browser, id, push = false) {
  if (!browser?.location?.href || !browser.history) return;
  const url = new URL(browser.location.href);
  if (url.searchParams.get("game") !== "light") return;
  if (id) url.searchParams.set("fase", id);
  else url.searchParams.delete("fase");
  if (url.href !== browser.location.href)
    browser.history[push ? "pushState" : "replaceState"](null, "", url);
}
