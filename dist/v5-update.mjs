// Só oferece a troca quando a próxima versão já está pronta no cache.
// Não limpa armazenamento local nem recarrega uma partida em andamento.
if ("serviceWorker" in navigator && window.isSecureContext) {
  let registration,
    requested = false,
    activated = false;
  const banner = document.createElement("aside");
  banner.className = "v5-update-banner";
  banner.hidden = true;
  banner.setAttribute("aria-label", "Atualização disponível");
  const message = document.createElement("p");
  message.textContent = "Uma nova versão do Intuição está pronta.";
  const apply = document.createElement("button");
  apply.type = "button";
  apply.textContent = "Atualizar agora";
  banner.append(message, apply);
  document.body.append(banner);
  const playing = () => document.body.classList.contains("board-first");
  const refresh = () => {
    if (requested && activated && !playing()) {
      location.reload();
      return;
    }
    banner.hidden = !(registration?.waiting && !playing());
  };
  const watch = () => {
    const installing = registration?.installing;
    if (installing) installing.addEventListener("statechange", refresh);
    refresh();
  };
  navigator.serviceWorker.ready
    .then(async (r) => {
      registration = r;
      r.addEventListener("updatefound", watch);
      watch();
    })
    .catch(() => {});
  new MutationObserver(refresh).observe(document.body, {
    attributes: true,
    attributeFilter: ["class"],
  });
  apply.addEventListener("click", () => {
    if (!registration?.waiting || playing()) return;
    requested = true;
    apply.disabled = true;
    message.textContent = "Preparando a nova versão…";
    registration.waiting.postMessage({ type: "INTUICAO_UPDATE_READY" });
  });
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (requested) {
      activated = true;
      refresh();
    }
  });
}
