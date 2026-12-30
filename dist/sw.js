// Arquivos estáticos somente. Nenhum dado de progresso é lido pelo service worker.
importScripts("./app-cache-list.js");
const CACHE = "intuicao-app-" + self.registration.scope + "-" + self.APP_CACHE_VERSION;
const ROOT = new URL(self.registration.scope);
const INDEX = new URL("index.html", ROOT).href;
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      for (let i = 0; i < self.APP_FILES.length; i += 40) {
        await cache.addAll(self.APP_FILES.slice(i, i + 40).map((file) => new URL(file, ROOT).href));
      }
      // Uma nova versão aguarda a saída das abas da versão anterior.
    })(),
  );
});
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      const prefix = "intuicao-app-" + self.registration.scope + "-";
      for (const name of await caches.keys())
        if (name.startsWith(prefix) && name !== CACHE) await caches.delete(name);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const request = event.request,
    url = new URL(request.url);
  if (
    request.method !== "GET" ||
    url.origin !== ROOT.origin ||
    !url.pathname.startsWith(ROOT.pathname)
  )
    return;
  if (request.mode === "navigate") {
    const relative = url.pathname.slice(ROOT.pathname.length);
    const legacy = relative.replace(/\/index\.html$|\/$/g, "");
    if (
      /^(trama|vertice|divisa|orbita|lastro|vazante|enlace|dobra|elo|prumo|pulso|mirante)$/.test(
        legacy,
      )
    ) {
      event.respondWith(Promise.resolve(Response.redirect(new URL("?game=" + legacy, ROOT).href)));
      return;
    }
    if (relative === "" || relative === "index.html") {
      // HTML e módulos devem vir da mesma versão enquanto esta aba está ativa.
      event.respondWith(
        caches
          .open(CACHE)
          .then((cache) => cache.match(INDEX))
          .then((cached) => cached || fetch(request)),
      );
    }
    return;
  }
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(request, { ignoreSearch: true });
      return cached || fetch(request);
    })(),
  );
});

// A troca de versão é feita somente por uma ação explícita na interface, quando
// não há partida aberta. O cache estático não inclui o progresso local.
self.addEventListener("message", (event) => {
  if (event.data?.type === "INTUICAO_UPDATE_READY") self.skipWaiting();
});
