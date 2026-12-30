// Move o controle original, inclusive seu estado e eventos. Não clona partidas.
const START = "#c-start-duel,#b-start,#ce-start,#nv-start";
const media = matchMedia("(max-width: 760px)");
const main = document.getElementById("main");
const original = new WeakMap();
function movePreservingFocus(button, parent, before) {
  const focused = button.ownerDocument.activeElement === button;
  parent.insertBefore(button, before);
  if (focused && !button.disabled) button.focus({ preventScroll: true });
}
function normalize(root) {
  const button = root.querySelector(START);
  if (!button) return;
  if (!media.matches) {
    const pos = original.get(button);
    if (pos?.parentNode) {
      movePreservingFocus(button, pos.parentNode, pos.nextSibling);
      pos.remove();
      original.delete(button);
    }
    button.classList.remove("mobile-duel-start");
    return;
  }
  const customized = button.id === "ce-start";
  const setup = customized
    ? root.querySelector("#ce-customize")
    : root.querySelector('[data-selection-section="setup"]');
  if (!setup) return;
  if (!original.has(button)) {
    const mark = button.ownerDocument.createComment("posição desktop do início");
    button.before(mark);
    original.set(button, mark);
  }
  const anchor = customized ? setup.querySelector(":scope>summary")?.nextSibling : setup.firstChild;
  if (button.parentNode !== setup || button !== anchor)
    movePreservingFocus(button, setup, anchor || null);
  button.classList.add("mobile-duel-start");
}
let queued = false;
function apply() {
  queued = false;
  for (const root of main?.querySelectorAll(".level-screen") || [])
    if (!root.closest("[hidden]")) normalize(root);
}
function schedule() {
  if (!queued) {
    queued = true;
    requestAnimationFrame(apply);
  }
}
if (main) {
  new MutationObserver(schedule).observe(main, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["hidden"],
  });
  media.addEventListener?.("change", schedule);
  window.addEventListener("popstate", schedule);
  schedule();
}
