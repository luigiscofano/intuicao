// Gestos horizontais são uma alternativa aos botões, nunca uma ação de jogo.
// Mantém os eventos passivos para não bloquear rolagem, zoom e gestos do navegador.
const RESERVED =
  "button,a,input,select,textarea,label,summary,details,[contenteditable],[role=button],[role=slider],nav,#library-controls,#library-filters,[data-no-swipe],dialog";
export function swipeDirection(dx, dy, elapsed, scrollDelta = 0) {
  if (
    elapsed > 850 ||
    Math.abs(scrollDelta) > 12 ||
    Math.abs(dx) < 76 ||
    Math.abs(dy) > 42 ||
    Math.abs(dx) < 1.8 * Math.abs(dy)
  )
    return null;
  return dx < 0 ? 1 : -1;
}
export function installMainSwipe(
  main,
  { currentTab, navigateTab, tabOrder },
  win = globalThis.window,
) {
  if (!main || !win) return;
  let gesture = null;
  let completedCard = null;
  // Cartões grandes são área útil para o gesto; um deslize completo não é clique.
  main.addEventListener(
    "click",
    (event) => {
      if (
        completedCard &&
        win.performance.now() < completedCard.until &&
        event.target.closest?.("button.has-game-nav-icon") === completedCard.node
      ) {
        event.preventDefault();
        event.stopImmediatePropagation();
        completedCard = null;
      } else if (completedCard && win.performance.now() >= completedCard.until)
        completedCard = null;
    },
    true,
  );
  const canSwipe = () =>
    tabOrder.includes(currentTab()) &&
    !win.document.querySelector("dialog[open]") &&
    (win.visualViewport?.scale ?? 1) <= 1.01;
  const horizScroll = (node) => {
    for (let el = node; el && el !== main; el = el.parentElement) {
      const overflow = win.getComputedStyle(el).overflowX;
      if (/auto|scroll/.test(overflow) && el.scrollWidth > el.clientWidth + 1) return true;
    }
    return false;
  };
  main.addEventListener(
    "touchstart",
    (event) => {
      gesture = null;
      completedCard = null;
      if (event.touches.length !== 1 || !canSwipe()) return;
      const t = event.touches[0],
        target = event.target;
      const card = target.closest?.("button.has-game-nav-icon[data-v5-family]");
      const reserved = target.closest?.(RESERVED);
      // Reserva as bordas para voltar/avançar nativamente no iOS e Android.
      if (
        t.clientX < 24 ||
        t.clientX > win.innerWidth - 24 ||
        (reserved && reserved !== card) ||
        horizScroll(target)
      )
        return;
      gesture = {
        x: t.clientX,
        y: t.clientY,
        id: t.identifier,
        time: win.performance.now(),
        scroll: win.scrollY,
        tab: currentTab(),
        card,
      };
    },
    { passive: true },
  );
  main.addEventListener(
    "touchmove",
    (event) => {
      if (!gesture) return;
      const t = event.touches[0];
      if (
        event.touches.length !== 1 ||
        t.identifier !== gesture.id ||
        Math.abs(t.clientY - gesture.y) > 42 ||
        !canSwipe()
      )
        gesture = null;
    },
    { passive: true },
  );
  main.addEventListener("touchcancel", () => (gesture = null), { passive: true });
  main.addEventListener(
    "touchend",
    (event) => {
      const start = gesture;
      gesture = null;
      if (
        !start ||
        event.touches.length ||
        !canSwipe() ||
        currentTab() !== start.tab ||
        win.getSelection()?.type === "Range"
      )
        return;
      const t = [...event.changedTouches].find((touch) => touch.identifier === start.id);
      if (!t) return;
      const direction = swipeDirection(
        t.clientX - start.x,
        t.clientY - start.y,
        win.performance.now() - start.time,
        win.scrollY - start.scroll,
      );
      const index = tabOrder.indexOf(start.tab);
      if (direction && tabOrder[index + direction]) {
        if (start.card) completedCard = { node: start.card, until: win.performance.now() + 450 };
        navigateTab(tabOrder[index + direction]);
      }
    },
    { passive: true },
  );
}
