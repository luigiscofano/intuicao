/** Toque tátil sem capturar gestos nem substituir o clique nativo.
 * Em browsers de toque :active pode só aparecer ao soltar o dedo. O estado
 * visual é transitório, não lê engine, perfil, preferências nem histórico. */
const CONTROLS = [
  ".app-dock button",
  "#library-feature a",
  "#categories button",
  "#library-filters button",
  "#main>.games>button",
  ".level-screen.unified-selection button",
  ".app-top-page button",
  "#personal-v5 :is(button,a)",
  "#v8-profile-home button",
  "#v5-atelier button",
  ".approved-action-panel button",
  ".approved-heading-actions button",
  ".app-install-dialog button",
  "#preferences-open",
  "#about-open",
  ".v8-more>summary",
  "#progress-page :is(button,a)",
].join(",");

export function initAppPress(doc = globalThis.document, win = doc?.defaultView) {
  if (!doc || !win) return () => {};
  let press = null;
  const options = { capture: true, passive: true };
  const clear = () => {
    press?.control.removeAttribute("data-app-press");
    press = null;
  };
  function start(event) {
    if (!event.isPrimary || event.button !== 0) return;
    const control = event.target.closest?.(CONTROLS);
    if (!control || control.matches(':disabled,[aria-disabled="true"]')) return;
    clear();
    press = { control, id: event.pointerId, x: event.clientX, y: event.clientY };
    control.setAttribute("data-app-press", "");
  }
  function move(event) {
    if (press?.id !== event.pointerId) return;
    // Ao começar uma rolagem ou arrasto, abandona apenas o efeito visual.
    if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > 10) clear();
  }
  function end(event) {
    if (press?.id === event.pointerId) clear();
  }
  doc.addEventListener("pointerdown", start, options);
  doc.addEventListener("pointermove", move, options);
  doc.addEventListener("pointerup", end, options);
  doc.addEventListener("pointercancel", end, options);
  win.addEventListener("blur", clear);
  return () => {
    clear();
    doc.removeEventListener("pointerdown", start, options);
    doc.removeEventListener("pointermove", move, options);
    doc.removeEventListener("pointerup", end, options);
    doc.removeEventListener("pointercancel", end, options);
    win.removeEventListener("blur", clear);
  };
}
if (typeof document !== "undefined") initAppPress();
