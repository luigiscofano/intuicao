import { prefersReducedUIMotion } from './ui-motion.mjs';

// A borda elástica é um retorno visual, não uma alteração da posição de rolagem.
// Não captura o gesto, não bloqueia o clique e deixa a barra inferior fixa.
const installed = new WeakMap();
const IGNORE = 'dialog[open],canvas,[data-no-swipe],.logic-board,.collection-board,.board,[id$="-board"]';
const KEY_SCROLL = new Set(['ArrowDown', 'PageDown', 'End', ' ']);

export function reachesScrollEnd(scrollTop, scrollHeight, viewportHeight) {
  const range = scrollHeight - viewportHeight;
  return range > 2 && scrollTop >= range - 2;
}

export function installScrollBounce(doc = globalThis.document, win = doc?.defaultView) {
  if (!doc?.documentElement || !win) return () => {};
  if (installed.has(doc)) return installed.get(doc);
  const root = doc.documentElement;
  const surfaces = [doc.getElementById('main'), doc.querySelector('body > footer')].filter(Boolean);
  const clock = () => win.performance.now();
  let atEnd = false;
  let lastDown = -Infinity;
  let lastBounce = -Infinity;
  let touch = null;
  let animations = [];
  const limit = () => {
    const scroller = doc.scrollingElement || root;
    return reachesScrollEnd(scroller.scrollTop, scroller.scrollHeight, scroller.clientHeight);
  };
  function syncEnd() {
    atEnd = limit();
    root.toggleAttribute('data-scroll-end', atEnd);
  }
  function stop() {
    for (const animation of animations) animation.cancel();
    animations = [];
  }
  function reset() {
    lastDown = -Infinity;
    touch = null;
    stop();
    syncEnd();
  }
  function relevant(target) {
    const element = target?.nodeType === 1 ? target : target?.parentElement;
    if (!element || element.closest(IGNORE) || doc.querySelector('dialog[open]')) return false;
    // Uma região rolável interna deve responder por si, sem sacudir o documento.
    for (let node = element; node && node !== doc.body && node !== root; node = node.parentElement) {
      const { overflowY } = win.getComputedStyle(node);
      if (/(auto|scroll)/.test(overflowY) && node.scrollHeight > node.clientHeight + 2) return false;
    }
    return true;
  }
  function bounce() {
    if (!limit() || prefersReducedUIMotion(doc, win) || clock() - lastBounce < 650) return;
    lastBounce = clock();
    stop();
    for (const surface of surfaces) {
      if (surface.hidden || !surface.animate) continue;
      const rect = surface.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > win.innerHeight) continue;
      const animation = surface.animate([
        { translate: '0 0', offset: 0 },
        { translate: '0 -13px', offset: .31, easing: 'cubic-bezier(.16,1,.3,1)' },
        { translate: '0 -2px', offset: .64 },
        { translate: '0 -4px', offset: .81 },
        { translate: '0 0', offset: 1 },
      ], { duration: 340, easing: 'ease-out', fill: 'none' });
      animations.push(animation);
      animation.finished?.then(() => { animations = animations.filter(a => a !== animation); }, () => {});
    }
  }
  function downward() {
    lastDown = clock();
    if (limit()) bounce();
  }
  function onScroll() {
    const wasEnd = atEnd;
    syncEnd();
    if (atEnd && !wasEnd && clock() - lastDown < 1200) bounce();
    if (!atEnd && animations.length) stop();
  }
  function onWheel(event) {
    if (event.ctrlKey || !relevant(event.target) || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
    if (event.deltaY > 0) downward();
    else if (event.deltaY < 0) { lastDown = -Infinity; stop(); }
  }
  function onTouchStart(event) {
    touch = null;
    lastDown = -Infinity;
    if (event.touches.length !== 1 || !relevant(event.target)) return;
    const point = event.touches[0];
    touch = { x: point.clientX, y: point.clientY, lastY: point.clientY };
  }
  function onTouchMove(event) {
    if (!touch || event.touches.length !== 1) { touch = null; return; }
    const point = event.touches[0];
    const dy = touch.y - point.clientY;
    if (Math.abs(point.clientX - touch.x) > Math.abs(dy)) return;
    if (dy > 8 && touch.lastY - point.clientY > 0) downward();
    if (point.clientY - touch.lastY > 4) { lastDown = -Infinity; stop(); }
    touch.lastY = point.clientY;
  }
  function onKey(event) {
    if (!KEY_SCROLL.has(event.key) || event.shiftKey || event.ctrlKey || event.metaKey ||
        event.target?.closest?.('input,textarea,select,button,a,[contenteditable]') || !relevant(event.target)) return;
    downward();
  }
  const events = [
    ['scroll', onScroll], ['wheel', onWheel], ['touchstart', onTouchStart],
    ['touchmove', onTouchMove], ['touchend', () => { touch = null; }],
    ['touchcancel', () => { touch = null; }], ['keydown', onKey],
    ['resize', reset], ['popstate', reset], ['intuicao:profile-route', reset],
    ['pagehide', reset],
  ];
  for (const [type, handler] of events) win.addEventListener(type, handler, { passive: true });
  const media = win.matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => { if (prefersReducedUIMotion(doc, win)) { stop(); lastDown = -Infinity; } };
  media.addEventListener?.('change', reduced);
  const preference = new win.MutationObserver(reduced);
  preference.observe(root, { attributes: true, attributeFilter: ['data-ui-reduced-motion'] });
  syncEnd();
  const cleanup = () => {
    for (const [type, handler] of events) win.removeEventListener(type, handler);
    preference.disconnect();
    media.removeEventListener?.('change', reduced);
    stop();
    root.removeAttribute('data-scroll-end');
    installed.delete(doc);
  };
  installed.set(doc, cleanup);
  return cleanup;
}
