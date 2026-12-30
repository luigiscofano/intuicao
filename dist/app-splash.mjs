/** Abertura aprovada: recortes exatos da imagem oficial de marca, sem alterar
 * o logotipo nem os recursos da partida. Todos os tempos estão em segundos. */
export const SPLASH_TIMING = Object.freeze({
  tileStart: 0,
  tileDuration: 0.7935,
  stagger: 0.03,
  contact: 0.8835,
  composeStart: 0.9,
  composeDuration: 0.675,
  wordStart: 1.575,
  wordDuration: 0.495,
  hold: 1,
  fadeStart: 3.07,
  fadeDuration: 0.26,
  total: 3.33,
});
const SOURCE = "platform-assets/intuicao-logo-azulejos.png";
const splashStorageName = "intuicao.splash.seen.v1";
const motionStorageName = "intuicao.ui-motion.v1";
// As coordenadas são os recortes originais da prévia aprovada.
const TILES = [
  [30, 30, 179, 178],
  [210, 30, 181, 178],
  [30, 210, 179, 181],
  [210, 210, 181, 181],
];
const WORD = [470, 25, 1325, 370];
const COLORS = ["#39654c", "#244b63", "#c99f37", "#315b46"];
const STARTS = [
  [-60, -54],
  [60, -54],
  [-60, 54],
  [60, 54],
];
const clamp = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => {
  const p = clamp(x);
  return p * p * (3 - 2 * p);
};
const interpolate = (a, b, t) => a + (b - a) * t;
// Derivada inicial positiva, aceleração curta e chegada com velocidade zero.
const enter = (x) => {
  const p = clamp(x);
  return p >= 1 - 1e-9 ? 1 : 0.8 * p + 1.4 * p * p - 1.2 * p * p * p;
};

export function splashPose(t, width, height) {
  const q = SPLASH_TIMING;
  const scale = Math.min(width / 540, height / 700, 1.35);
  const progress = ease((t - q.composeStart) / q.composeDuration);
  const side = interpolate(128, 69, progress) * scale;
  const wordScale = 0.197 * scale;
  const finalWidth = (69 + 15) * scale + WORD[2] * wordScale;
  const finalCenter = (width - finalWidth) / 2 + (69 * scale) / 2;
  const cx = interpolate(width / 2, finalCenter, progress),
    cy = height * 0.464;
  const tiles = TILES.map((source, i) => {
    const raw = clamp((t - q.tileStart - i * q.stagger) / q.tileDuration);
    const local = enter(raw);
    const [ox, oy] = STARTS[i],
      row = Math.floor(i / 2),
      col = i % 2;
    return {
      source,
      x: cx + (col === 0 ? -0.25 : 0.25) * side + ox * scale * (1 - local),
      y: cy + (row === 0 ? -0.25 : 0.25) * side + oy * scale * (1 - local),
      size: side * 0.5 * (0.78 + 0.22 * local + Math.sin(Math.PI * local) * 0.06),
      angle: ((i === 0 || i === 3 ? -9 : 9) * (1 - local) * Math.PI) / 180,
      opacity: Math.min(1, 0.16 + raw * 6),
    };
  });
  const reveal = ease((t - q.wordStart) / q.wordDuration);
  const word = {
    x: finalCenter + (69 / 2 + 15) * scale,
    y: cy - (WORD[3] * wordScale) / 2,
    width: WORD[2] * wordScale,
    height: WORD[3] * wordScale,
    reveal,
  };
  // No encontro das quatro peças, pequenas gotas cerâmicas saem das emendas.
  // São posições determinísticas, discretas e acabam antes da palavra entrar.
  const age = (t - q.contact) / 0.4;
  const particles = [];
  if (age >= 0 && age < 1) {
    const travel = 1 - Math.pow(1 - age, 2);
    for (let i = 0; i < 12; i++) {
      const edge = Math.floor(i / 3),
        fan = i % 3;
      const axis = -Math.PI / 2 + (edge * Math.PI) / 2;
      const angle = axis + (fan - 1) * 0.3;
      const distance = (12 + fan * 7) * scale * travel;
      // As partículas nascem nas quatro pontas das emendas, saindo do
      // contorno: permanecem visíveis em vez de se perder na cor dos azulejos.
      const seam = 63 * scale;
      particles.push({
        x: width / 2 + Math.cos(axis) * seam + Math.cos(angle) * distance,
        y: cy + Math.sin(axis) * seam + Math.sin(angle) * distance,
        radius: (1.55 + fan * 0.3) * scale * (1 - 0.45 * age),
        color: COLORS[(edge + fan) % 4],
        opacity: 0.88 * (1 - age),
      });
    }
  }
  return { tiles, word, particles, opacity: 1 - ease((t - q.fadeStart) / q.fadeDuration) };
}

/** Recortes pintados uma vez; as transformações e opacidades são animadas
 * pelo compositor. Não redesenhamos um canvas a cada quadro durante a
 * inicialização dos motores. A matemática é a mesma da prévia aprovada. */
function animateBrand(doc, overlay, source, width, height) {
  const q = SPLASH_TIMING,
    scale = Math.min(width / 540, height / 700, 1.35);
  const animations = [];
  const sharedTime = doc.timeline?.currentTime;
  function animate(element, frames, options) {
    const motion = element.animate(frames, { fill: "both", easing: "linear", ...options });
    if (Number.isFinite(sharedTime)) motion.startTime = sharedTime;
    animations.push(motion);
    return motion;
  }
  function layer(className, parent) {
    const node = doc.createElement("span");
    node.className = className;
    parent.append(node);
    return node;
  }
  function crop(node, [x, y, w, h]) {
    // O fundo inteiro é dimensionado uma vez; sua área visível é o recorte
    // exato usado no PNG original, não um desenho reconstituído.
    node.style.backgroundImage = 'url("' + source.src + '")';
    node.style.backgroundSize =
      (source.naturalWidth / w) * 100 + "% " + (source.naturalHeight / h) * 100 + "%";
    node.style.backgroundPosition =
      (x / (source.naturalWidth - w)) * 100 + "% " + (y / (source.naturalHeight - h)) * 100 + "%";
  }
  const centerY = height * 0.464,
    side = 128 * scale,
    tileSize = side / 2;
  const mosaic = layer("splash-mosaic", overlay);
  Object.assign(mosaic.style, {
    width: side + "px",
    height: side + "px",
    left: (width - side) / 2 + "px",
    top: centerY - side / 2 + "px",
  });
  for (let i = 0; i < TILES.length; i++) {
    const tile = layer("splash-tile", mosaic),
      row = Math.floor(i / 2),
      col = i % 2;
    Object.assign(tile.style, {
      width: tileSize + "px",
      height: tileSize + "px",
      left: col * tileSize + "px",
      top: row * tileSize + "px",
    });
    crop(tile, TILES[i]);
    const cx = width / 2 + (col === 0 ? -0.25 : 0.25) * side;
    const cy = centerY + (row === 0 ? -0.25 : 0.25) * side;
    const frames = [];
    for (let n = 0; n <= 24; n++) {
      const offset = n / 24,
        value = splashPose(q.contact * offset, width, height).tiles[i];
      frames.push({
        offset,
        transform: `translate(${value.x - cx}px,${value.y - cy}px) rotate(${value.angle}rad) scale(${value.size / tileSize})`,
        opacity: value.opacity,
      });
    }
    animate(tile, frames, { duration: q.contact * 1000 });
  }
  const final = splashPose(q.wordStart + q.wordDuration, width, height);
  const finalCenter = final.tiles[0].x + (69 * scale) / 4;
  animate(
    mosaic,
    [
      { transform: "translateX(0) scale(1)" },
      { transform: `translateX(${finalCenter - width / 2}px) scale(${69 / 128})` },
    ],
    {
      duration: q.composeDuration * 1000,
      delay: q.composeStart * 1000,
      easing: "cubic-bezier(.42,0,.58,1)",
    },
  );
  // Partículas aparecem somente no instante de contato e saem pelas emendas.
  for (let i = 0; i < 12; i++) {
    const dot = layer("splash-particle", overlay),
      edge = Math.floor(i / 3),
      fan = i % 3;
    const axis = -Math.PI / 2 + (edge * Math.PI) / 2,
      angle = axis + (fan - 1) * 0.3;
    const radius = (1.55 + fan * 0.3) * scale,
      seam = 63 * scale,
      distance = (12 + fan * 7) * scale;
    Object.assign(dot.style, {
      width: 2 * radius + "px",
      height: 2 * radius + "px",
      left: width / 2 + Math.cos(axis) * seam - radius + "px",
      top: centerY + Math.sin(axis) * seam - radius + "px",
      background: COLORS[(edge + fan) % 4],
    });
    animate(
      dot,
      [
        { offset: 0, opacity: 0, transform: "translate(0,0) scale(1)" },
        { offset: 0.05, opacity: 0.82, transform: "translate(0,0) scale(1)" },
        {
          offset: 1,
          opacity: 0,
          transform: `translate(${Math.cos(angle) * distance}px,${Math.sin(angle) * distance}px) scale(.55)`,
        },
      ],
      { duration: 400, delay: q.contact * 1000, easing: "ease-out" },
    );
  }
  const word = layer("splash-word", overlay),
    w = final.word;
  Object.assign(word.style, {
    left: w.x + "px",
    top: w.y + "px",
    width: w.width + "px",
    height: w.height + "px",
  });
  crop(word, WORD);
  animate(
    word,
    [
      { clipPath: "inset(0 100% 0 0)", opacity: 0 },
      { clipPath: "inset(0 0 0 0)", opacity: 1 },
    ],
    {
      duration: q.wordDuration * 1000,
      delay: q.wordStart * 1000,
      easing: "cubic-bezier(.42,0,.58,1)",
    },
  );
  const end = animate(overlay, [{ opacity: 1 }, { opacity: 0 }], {
    duration: q.fadeDuration * 1000,
    delay: q.fadeStart * 1000,
    easing: "ease-in-out",
  });
  return { animations, end };
}

export function shouldPlaySplash({
  url,
  navigationType,
  manualReduce,
  systemReduce,
  hidden,
  seen,
  restored = false,
}) {
  if (
    manualReduce ||
    systemReduce ||
    hidden ||
    seen ||
    restored ||
    navigationType === "back_forward" ||
    navigationType === "reload"
  )
    return false;
  // Uma rota para partida, categoria, perfil ou outras telas precisa abrir
  // diretamente. A única opção neutra é o modo instalado na raiz.
  return (
    !url.hash &&
    [...url.searchParams].every(([key, value]) => key === "app" && value === "1") &&
    !/\/(?:[^/]+)\.html$/i.test(url.pathname.replace(/\/index\.html$/i, "/"))
  );
}

export function initAppSplash(doc = globalThis.document, win = doc?.defaultView) {
  if (!doc?.body || !win) return;
  const root = doc.documentElement;
  if (root.dataset.splashGate === "cancelled") return;
  const media = win.matchMedia("(prefers-reduced-motion: reduce)");
  let manualReduce = false,
    seen = false;
  try {
    manualReduce = win.localStorage.getItem(motionStorageName) === "reduce";
  } catch {}
  try {
    seen = win.sessionStorage.getItem(splashStorageName) === "1";
  } catch {}
  if (
    !shouldPlaySplash({
      url: new URL(win.location.href),
      navigationType: win.performance.getEntriesByType("navigation")[0]?.type,
      manualReduce,
      systemReduce: media.matches,
      hidden: doc.hidden,
      seen,
      restored: Boolean(win.history.state?.intuicaoLibraryPosition),
    })
  ) {
    delete root.dataset.splashGate;
    return;
  }
  try {
    win.sessionStorage.setItem(splashStorageName, "1");
  } catch {}
  const overlay = doc.createElement("div");
  overlay.id = "intuicao-splash";
  overlay.setAttribute("aria-hidden", "true");
  // A camada é click-through também antes do primeiro desenho.
  doc.body.append(overlay);
  delete root.dataset.splashGate;
  if (!overlay.animate) {
    overlay.remove();
    return;
  }
  const img = new win.Image();
  const options = { capture: true, passive: true };
  let stopped = false,
    loadTimeout = 0,
    animations = [],
    drawnWidth = 0,
    drawnHeight = 0;
  const preferenceObserver = new win.MutationObserver(() => {
    if (root.getAttribute("data-ui-reduced-motion") === "true") finish();
  });
  let initialModulesDone =
    doc.readyState === "complete" ||
    Boolean(win.performance.getEntriesByType("navigation")[0]?.domContentLoadedEventStart);
  function ready() {
    initialModulesDone = true;
  }
  function focus(event) {
    // Os motores montam títulos e focos temporários durante os módulos de
    // inicialização. Só um foco na interface pronta encerra a abertura.
    if (
      initialModulesDone &&
      event.target.getClientRects?.().length &&
      !event.target.closest?.("[hidden]")
    )
      finish();
  }
  function finish() {
    if (stopped) return;
    stopped = true;
    for (const animation of animations) animation.cancel();
    win.clearTimeout(loadTimeout);
    overlay.remove();
    for (const type of ["pointerdown", "keydown", "wheel", "touchstart"])
      doc.removeEventListener(type, finish, options);
    doc.removeEventListener("focusin", focus, options);
    doc.removeEventListener("DOMContentLoaded", ready);
    doc.removeEventListener("visibilitychange", visibility);
    win.removeEventListener("pagehide", finish);
    win.removeEventListener("popstate", finish);
    win.removeEventListener("resize", resized);
    media.removeEventListener?.("change", reduced);
    preferenceObserver.disconnect();
    img.onload = null;
    img.onerror = null;
  }
  function visibility() {
    if (doc.hidden) finish();
  }
  function reduced() {
    if (media.matches) finish();
  }
  function resized() {
    // O navegador móvel dispara resize de montagem mesmo sem rotação.
    // Só uma mudança real de dimensão depois da página pronta encerra.
    if (
      initialModulesDone &&
      animations.length &&
      (Math.abs(overlay.clientWidth - drawnWidth) > 2 ||
        Math.abs(overlay.clientHeight - drawnHeight) > 2)
    )
      finish();
  }
  for (const type of ["pointerdown", "keydown", "wheel", "touchstart"])
    doc.addEventListener(type, finish, options);
  doc.addEventListener("focusin", focus, options);
  doc.addEventListener("DOMContentLoaded", ready, { once: true });
  doc.addEventListener("visibilitychange", visibility);
  win.addEventListener("pagehide", finish);
  win.addEventListener("popstate", finish);
  win.addEventListener("resize", resized, { passive: true });
  media.addEventListener?.("change", reduced);
  preferenceObserver.observe(root, {
    attributes: true,
    attributeFilter: ["data-ui-reduced-motion"],
  });
  // Se a imagem não estiver disponível rapidamente, mostrar a página já
  // montada, sem segurar o jogador esperando um recurso decorativo.
  loadTimeout = win.setTimeout(finish, 500);
  img.onerror = finish;
  img.onload = () => {
    if (stopped) return;
    win.clearTimeout(loadTimeout);
    if (doc.documentElement.getAttribute("data-ui-reduced-motion") === "true") {
      finish();
      return;
    }
    drawnWidth = overlay.clientWidth;
    drawnHeight = overlay.clientHeight;
    try {
      const motion = animateBrand(doc, overlay, img, drawnWidth, drawnHeight);
      animations = motion.animations;
      // Mesmo se um navegador interromper uma animação sem resolver a
      // promessa, a camada decorativa nunca fica por tempo indefinido.
      loadTimeout = win.setTimeout(finish, (SPLASH_TIMING.total + 0.3) * 1000);
      motion.end.finished?.then(finish, () => {});
    } catch {
      finish();
    }
  };
  img.src = new URL(SOURCE, doc.baseURI).href;
  return finish;
}
if (typeof document !== "undefined") {
  if (document.body) initAppSplash();
  else document.addEventListener("DOMContentLoaded", () => initAppSplash(), { once: true });
}
