import { prefersReducedUIMotion } from "./ui-motion.mjs";

// O celular usa a física de rolagem do navegador, como no Dot & Rule.
// A mola visual legada fica exclusiva do desktop sem toque.
const installed = new WeakMap();
const NATIVE_SCROLL_MEDIA = "(any-pointer: coarse), (max-width: 760px), (display-mode: standalone)";
const IGNORE =
  'dialog[open],canvas,[data-no-swipe],.logic-board,.collection-board,.board,[id$="-board"]';
const DOWN_KEYS = new Set(["ArrowDown", "PageDown", "End", " "]);
const UP_KEYS = new Set(["ArrowUp", "PageUp", "Home"]);

export function reachesScrollEnd(scrollTop, scrollHeight, viewportHeight) {
  const range = scrollHeight - viewportHeight;
  return range > 2 && scrollTop >= range - 2;
}

export function reachesScrollStart(scrollTop, scrollHeight, viewportHeight) {
  return scrollHeight - viewportHeight > 2 && scrollTop <= 2;
}

export function installScrollBounce(doc = globalThis.document, win = doc?.defaultView) {
  if (!doc?.documentElement || !win) return () => {};
  if (installed.has(doc)) return installed.get(doc);

  const media = win.matchMedia(NATIVE_SCROLL_MEDIA);
  const appPreview = new URLSearchParams(win.location.search).get("app") === "1";
  let cleanupDesktop = null;

  function syncMode() {
    // No Safari/iOS instalado, navigator.standalone também é um sinal válido.
    // Não instalamos ouvintes nem bloqueamos a elasticidade nativa nesses modos.
    const native = media.matches || win.navigator.standalone === true || appPreview;
    if (native) {
      cleanupDesktop?.();
      cleanupDesktop = null;
    } else if (!cleanupDesktop) {
      cleanupDesktop = installDesktopScrollBounce(doc, win);
    }
  }

  media.addEventListener("change", syncMode);
  syncMode();

  const cleanup = () => {
    media.removeEventListener("change", syncMode);
    cleanupDesktop?.();
    installed.delete(doc);
  };
  installed.set(doc, cleanup);
  return cleanup;
}

function installDesktopScrollBounce(doc, win) {
  const root = doc.documentElement;
  const surfaces = () =>
    [
      doc.querySelector("body > header"),
      doc.querySelector(".app-dock"),
      doc.getElementById("main"),
      doc.querySelector("body > footer"),
    ].filter((node) => node && !node.hidden && win.getComputedStyle(node).position !== "fixed");
  const clock = () => win.performance.now();
  let atEnd = false,
    atStart = false;
  let lastIntent = -Infinity,
    direction = 0;
  const lastBounce = new Map();
  let touch = null;
  let animations = [];
  const limit = (side) => {
    const scroller = doc.scrollingElement || root;
    const check = side === 1 ? reachesScrollEnd : reachesScrollStart;
    return check(scroller.scrollTop, scroller.scrollHeight, scroller.clientHeight);
  };
  function syncEdges() {
    atEnd = limit(1);
    atStart = limit(-1);
    root.toggleAttribute("data-scroll-end", atEnd);
    root.toggleAttribute("data-scroll-start", atStart);
  }
  function stop() {
    for (const animation of animations) animation.cancel();
    animations = [];
  }
  function reset() {
    lastIntent = -Infinity;
    direction = 0;
    touch = null;
    stop();
    syncEdges();
  }
  function relevant(target) {
    const element = target?.nodeType === 1 ? target : target?.parentElement;
    if (!element || element.closest(IGNORE) || doc.querySelector("dialog[open]")) return false;
    // Uma região rolável interna deve responder por si, sem sacudir o documento.
    for (
      let node = element;
      node && node !== doc.body && node !== root;
      node = node.parentElement
    ) {
      const { overflowY } = win.getComputedStyle(node);
      if (/(auto|scroll)/.test(overflowY) && node.scrollHeight > node.clientHeight + 2)
        return false;
    }
    return true;
  }
  function bounce(side) {
    if (
      !limit(side) ||
      prefersReducedUIMotion(doc, win) ||
      clock() - (lastBounce.get(side) ?? -Infinity) < 650
    )
      return;
    lastBounce.set(side, clock());
    stop();
    // A mesma mola, em sentido oposto, acompanha a borda alcançada.
    const offset = (pixels) => `0 ${-side * pixels}px`;
    for (const surface of surfaces()) {
      if (surface.hidden || !surface.animate) continue;
      const rect = surface.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > win.innerHeight) continue;
      const animation = surface.animate(
        [
          { translate: "0 0", offset: 0 },
          { translate: offset(13), offset: 0.31, easing: "cubic-bezier(.16,1,.3,1)" },
          { translate: offset(2), offset: 0.64 },
          { translate: offset(4), offset: 0.81 },
          { translate: "0 0", offset: 1 },
        ],
        { duration: 340, easing: "ease-out", fill: "none" },
      );
      animations.push(animation);
      animation.finished?.then(
        () => {
          animations = animations.filter((a) => a !== animation);
        },
        () => {},
      );
    }
  }
  function intent(side) {
    if (direction && side !== direction) stop();
    direction = side;
    lastIntent = clock();
    if (limit(side)) bounce(side);
  }
  function onScroll() {
    const wasEnd = atEnd,
      wasStart = atStart;
    syncEdges();
    if (clock() - lastIntent < 1200) {
      if (atEnd && !wasEnd && direction === 1) bounce(1);
      if (atStart && !wasStart && direction === -1) bounce(-1);
    }
    if (!atStart && !atEnd && animations.length) stop();
  }
  function onWheel(event) {
    if (
      event.ctrlKey ||
      !relevant(event.target) ||
      Math.abs(event.deltaX) >= Math.abs(event.deltaY)
    )
      return;
    if (event.deltaY) intent(Math.sign(event.deltaY));
  }
  function onTouchStart(event) {
    touch = null;
    lastIntent = -Infinity;
    direction = 0;
    if (event.touches.length !== 1 || !relevant(event.target)) return;
    const point = event.touches[0];
    touch = { x: point.clientX, y: point.clientY, lastY: point.clientY };
  }
  function onTouchMove(event) {
    if (!touch || event.touches.length !== 1) {
      touch = null;
      return;
    }
    const point = event.touches[0];
    const dy = touch.y - point.clientY;
    if (Math.abs(point.clientX - touch.x) > Math.abs(dy)) return;
    const step = touch.lastY - point.clientY;
    if (Math.abs(dy) > 8 && Math.abs(step) > 0) intent(Math.sign(step));
    touch.lastY = point.clientY;
  }
  function onKey(event) {
    if (
      (!DOWN_KEYS.has(event.key) && !UP_KEYS.has(event.key)) ||
      event.ctrlKey ||
      event.metaKey ||
      event.target?.closest?.("input,textarea,select,button,a,[contenteditable]") ||
      !relevant(event.target)
    )
      return;
    if (event.shiftKey && event.key !== " ") return;
    intent(UP_KEYS.has(event.key) || event.shiftKey ? -1 : 1);
  }
  const events = [
    ["scroll", onScroll],
    ["wheel", onWheel],
    ["touchstart", onTouchStart],
    ["touchmove", onTouchMove],
    [
      "touchend",
      () => {
        touch = null;
      },
    ],
    [
      "touchcancel",
      () => {
        touch = null;
      },
    ],
    ["keydown", onKey],
    ["click", reset],
    ["resize", reset],
    ["popstate", reset],
    ["intuicao:profile-route", reset],
    ["pagehide", reset],
  ];
  for (const [type, handler] of events) win.addEventListener(type, handler, { passive: true });
  const media = win.matchMedia("(prefers-reduced-motion: reduce)");
  const reduced = () => {
    if (prefersReducedUIMotion(doc, win)) {
      stop();
      lastIntent = -Infinity;
      direction = 0;
    }
  };
  media.addEventListener?.("change", reduced);
  const preference = new win.MutationObserver(reduced);
  preference.observe(root, { attributes: true, attributeFilter: ["data-ui-reduced-motion"] });
  syncEdges();
  const cleanup = () => {
    for (const [type, handler] of events) win.removeEventListener(type, handler);
    preference.disconnect();
    media.removeEventListener?.("change", reduced);
    stop();
    root.removeAttribute("data-scroll-end");
    root.removeAttribute("data-scroll-start");
  };
  return cleanup;
}
