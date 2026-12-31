import { FAUNA_ART } from "./fauna-art.mjs";
import { FAUNA_INFO } from "./fauna-info-content.mjs";
import { faunaCropMarkup } from "./fauna-info.mjs";
import { lightLevels } from "./levels.mjs";
import { dailyChallenge } from "./daily-challenge.mjs";
import { resolveCampaignDaily, civilDay } from "./daily-archive.mjs";
import { lightPhaseShareUrl } from "./light-phase-route.mjs";
export const PROFILE_KEY = "intuicao.profile.local.v1";
export const PROFILE_COLORS = Object.freeze({
  mata: "#39654c",
  lago: "#244b63",
  ouro: "#a57a24",
  terra: "#96543b",
});
const TITLES = ["Explorador", "Observador", "Inventor", "Descobridor", "Amigo da natureza"];
const DEFAULT = { name: "", mascot: "capivara", color: "mata", title: "Explorador" };
export function normalizeProfile(value) {
  const p = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  return {
    name: typeof p.name === "string" ? p.name.trim().slice(0, 32) : "",
    mascot: FAUNA_ART.some((a) => a.id === p.mascot) ? p.mascot : DEFAULT.mascot,
    color: Object.hasOwn(PROFILE_COLORS, p.color) ? p.color : DEFAULT.color,
    title: TITLES.includes(p.title) ? p.title : DEFAULT.title,
  };
}
export function readProfile(storage) {
  try {
    return normalizeProfile(JSON.parse(storage?.getItem(PROFILE_KEY) || "{}"));
  } catch {
    return { ...DEFAULT };
  }
}
export function exportProfile(profile) {
  return JSON.stringify(
    { format: "intuicao-profile", version: 1, profile: normalizeProfile(profile) },
    null,
    2,
  );
}
export function parseProfile(raw) {
  const x = JSON.parse(raw);
  if (
    x?.format !== "intuicao-profile" ||
    x.version !== 1 ||
    !x.profile ||
    typeof x.profile !== "object" ||
    Array.isArray(x.profile)
  )
    throw new Error("Formato de perfil inválido.");
  return normalizeProfile(x.profile);
}
export function dailyPublicLink(date = new Date()) {
  const d =
    resolveCampaignDaily("light", civilDay("light", date), lightLevels) ??
    dailyChallenge("light", date, lightLevels.length);
  return lightPhaseShareUrl(
    "https://luigiscofano.github.io/intuicao/",
    lightLevels[d.index].id,
    d.day,
  );
}
/** Perfil é uma página independente; a edição tem endereço e histórico próprios. */
export function profilePageUrl(href, edit = false) {
  const url = new URL(href);
  for (const key of ["game", "category", "dia", "fase", "mesa", "screen", "edit"])
    url.searchParams.delete(key);
  url.searchParams.set("screen", "profile");
  if (edit) url.searchParams.set("edit", "1");
  return url;
}
export function isProfilePage(href) {
  const params = new URL(href).searchParams;
  return params.get("screen") === "profile" && !params.has("game");
}

function mount(){
 const main = document.getElementById("main"),
   categories = document.getElementById("categories"),
   nav = document.querySelector("#main > .games"),
   filters = document.getElementById("library-filters");
 if (!main || !categories || !nav || !filters || document.getElementById("personal-v5")) return;
 const mesa = categories.querySelector("[data-mesa]");let storage;try {
  storage = window.localStorage;
} catch {}
 let profile = readProfile(storage),
   draft = { ...profile },
   shareTrigger = null,
   profileOpen = false,
   returning = false,
   editOpen = false,
   editGeneration = 0;
 let hasProfile=false;try {
  hasProfile = Boolean(storage?.getItem(PROFILE_KEY));
} catch {}
 const root = document.createElement("section");root.id='personal-v5';root.hidden=true;root.setAttribute("aria-label", "Desafios da sua mesa");
 root.innerHTML = `<div class="v5-share-card"><p class="v5-eyebrow">JOGUEM A MESMA FASE</p><h2>Um desafio para um amigo</h2><p>Envie o Reflexos diário. Cada pessoa resolve no próprio aparelho e no seu ritmo.</p><div class="v5-share-actions"><a data-p-daily>Jogar desafio de hoje</a><button type="button" data-p-share aria-haspopup="dialog" aria-controls="v5-share">Compartilhar link</button></div><small>Não é uma partida online. Nenhum progresso pessoal acompanha o link.</small></div>`;
 nav.after(root);
 const shortcuts = document.createElement("div");shortcuts.className = "v5-mesa-shortcuts";shortcuts.hidden=true;shortcuts.innerHTML =
  '<button type="button" data-p-share-short aria-haspopup="dialog">Desafiar amigo</button>';filters.append(shortcuts);
 const profileHome = document.createElement("section");profileHome.id='v8-profile-home';profileHome.className = "app-top-page v8-profile-home";profileHome.hidden=true;profileHome.setAttribute("aria-labelledby", "v8-profile-title");
 profileHome.innerHTML = `<header class="v8-profile-home-header"><p class="v5-eyebrow">SEU CANTINHO</p><h2 id="v8-profile-title" tabindex="-1">Perfil</h2><p class="v8-profile-intro">Seu jeito de jogar, em um lugar só.</p></header><div class="v8-profile-home-grid"><div class="v5-profile-card"><div class="v5-mascot" data-p-avatar></div><div class="v5-profile-copy"><p class="v5-eyebrow">SEU CARTÃO</p><h2 data-p-name></h2><p data-p-sub></p><button type="button" data-p-edit aria-controls="v5-atelier">Criar meu perfil</button></div></div><section class="v8-profile-privacy"><h3>Seu perfil é local</h3><p>Escolha seu apelido, título, cor e mascote no Ateliê. Não há conta ou compras e nada modifica as fases.</p><p>Exporte ou importe suas escolhas pelo Ateliê; o backup de jogos fica em Ajustes.</p></section></div><p data-p-home-status role="status" aria-live="polite"></p>`;
 main.append(profileHome);
 // Criação e edição usam a mesma página, e o formulário só grava ao salvar.
 const atelier=document.createElement('section');atelier.id='v5-atelier';atelier.className = "app-top-page v5-personal-dialog v8-profile-page";atelier.hidden=true;atelier.setAttribute("aria-labelledby", "v5-atelier-title");
 atelier.innerHTML=`<header class="v8-profile-header"><button data-p-close aria-label="Voltar ao Perfil" type="button"><span aria-hidden="true">←</span> Perfil</button><div><p class="v5-eyebrow">ATELIÊ · SEU JEITO DE JOGAR</p><h2 id="v5-atelier-title" tabindex="-1">Criar meu perfil</h2><p>Escolha seu apelido, mascote e visual. Sem conta, sem compras e sem efeitos nas fases.</p></div></header>
 <div class="v8-profile-layout"><aside class="v8-profile-sidebar" aria-label="Prévia do perfil"><p class="v5-eyebrow">SEU CARTÃO</p><div class="v5-profile-card v5-profile-preview"><div class="v5-mascot" data-p-avatar></div><div><p class="v5-eyebrow">PRÉVIA</p><h3 data-p-name></h3><p data-p-sub></p></div></div><p class="v8-profile-note">O perfil fica neste navegador. Você pode mudar suas escolhas quando quiser.</p></aside>
 <form data-p-form><section class="v8-profile-panel"><h3>Sua identidade</h3><p>Como você quer que seu cartão apareça?</p><label class="v5-field">Apelido (opcional)<input name="name" maxlength="32" autocomplete="off" placeholder="Meu apelido" /></label><label class="v5-field">Título<select name="title">${TITLES.map(t=>'<option>'+t+'</option>').join('')}</select></label></section>
 <section class="v8-profile-panel"><fieldset><legend>Cor do perfil</legend><div class="v5-colors">${Object.entries(PROFILE_COLORS).map(([id,c],i)=>'<label><input type="radio" name="color" value="'+id+'"/><span style="--swatch:'+c+'"></span>'+['Mata','Lago','Ouro','Terra'][i]+'</label>').join('')}</div></fieldset></section>
 <section class="v8-profile-panel"><fieldset><legend>Escolha seu mascote</legend><div class="v5-mascot-grid">${FAUNA_ART.map(a=>'<label><input type="radio" name="mascot" value="'+a.id+'"/><div class="v5-mascot">'+faunaCropMarkup(a,'front')+'</div><span>'+FAUNA_INFO[a.id].name+'</span></label>').join('')}</div></fieldset></section>
 <div class="v8-profile-actions"><button class="v5-primary" type="submit">Salvar perfil</button><button type="button" data-p-close>Cancelar</button></div></form></div>
 <details class="v8-profile-data"><summary>Dados do perfil neste navegador</summary><p>Apelido e visual ficam neste aparelho. O arquivo abaixo não inclui favoritos, resultados nem progresso; o backup normal dos jogos continua em Configurações.</p><button type="button" data-p-export>Baixar perfil salvo</button><label class="v5-field">Importar perfil (confira e salve)<input type="file" accept="application/json,.json" data-p-import /></label></details><p role="status" aria-live="polite" data-p-status></p>`;
 main.append(atelier);
 const share = document.createElement("dialog");share.id='v5-share';share.className = "v5-personal-dialog v5-share-dialog";share.setAttribute("aria-labelledby", "v5-share-title");share.innerHTML =
  '<header><h2 id="v5-share-title">Desafie um amigo</h2><button type="button" data-p-close aria-label="Fechar compartilhamento">×</button></header><p>O link abre exatamente a mesma fase no site publicado. Não inclui nome, estado da partida ou progresso.</p><label class="v5-field">Endereço do desafio<input readonly data-p-url type="url" /></label><button type="button" class="v5-primary" data-p-copy>Copiar link</button><button type="button" data-p-close>Fechar</button><p data-p-share-status role="status" aria-live="polite"></p>';document.body.append(share);
 let shareUrl=dailyPublicLink();
 const form = atelier.querySelector("[data-p-form]"),
   status = atelier.querySelector("[data-p-status]"),
   heading = atelier.querySelector("#v5-atelier-title"),
   homeStatus = profileHome.querySelector("[data-p-home-status]");
 function render(target, p) {
   const avatar = target.querySelector("[data-p-avatar]");
   if (avatar.dataset.mascot !== p.mascot) {
     avatar.innerHTML = faunaCropMarkup(
       FAUNA_ART.find((a) => a.id === p.mascot),
       "front",
     );
     avatar.dataset.mascot = p.mascot;
   }
   target.querySelector("[data-p-name]").textContent = p.name || "Meu perfil";
   target.querySelector("[data-p-sub]").textContent = p.title + " · " + FAUNA_INFO[p.mascot].name;
   target
     .querySelector(".v5-profile-card")
     .style.setProperty("--profile-color", PROFILE_COLORS[p.color]);
 }
 function renderSaved() {
   render(profileHome, profile);
   profileHome.querySelector("[data-p-edit]").textContent = hasProfile
     ? "Editar meu perfil"
     : "Criar meu perfil";
 }
 function loadDraft() {
   form.elements.name.value = draft.name;
   form.elements.title.value = draft.title;
   form.elements.color.value = draft.color;
   form.elements.mascot.value = draft.mascot;
   render(atelier, draft);
 }
 function announceRoute() {
   window.dispatchEvent(new Event("intuicao:profile-route"));
   refresh();
 }
 function openProfile() {
   if (!isProfilePage(location.href) || editOpen) return;
   homeStatus.textContent = "";
   history.pushState(
     { intuicaoMesaFilter: history.state?.intuicaoMesaFilter, intuicaoProfileEdit: true },
     "",
     profilePageUrl(location.href, true),
   );
   announceRoute();
 }
 function leaveProfile() {
   if (!editOpen || returning) return;
   returning = true;
   // Ao editar a partir do cartão, volta ao registro original do Perfil.
   if (history.state?.intuicaoProfileEdit) {
     history.back();
     return;
   }
   // Um link direto para edição não cria histórico fictício.
   history.replaceState(
     { intuicaoMesaFilter: history.state?.intuicaoMesaFilter },
     "",
     profilePageUrl(location.href),
   );
   window.dispatchEvent(new PopStateEvent("popstate", { state: history.state }));
 }
 profileHome.querySelector("[data-p-edit]").addEventListener("click", openProfile);
 atelier
   .querySelectorAll("[data-p-close]")
   .forEach((button) => button.addEventListener("click", leaveProfile));
 form.addEventListener("input", () => {
   draft = normalizeProfile(Object.fromEntries(new FormData(form)));
   render(atelier, draft);
 });
 form.addEventListener("submit", (e) => {
   e.preventDefault();
   profile = normalizeProfile(Object.fromEntries(new FormData(form)));
   hasProfile = true;
   let ok = false;
   try {
     if (storage) {
       storage.setItem(PROFILE_KEY, JSON.stringify(profile));
       ok = true;
     }
   } catch {}
   renderSaved();
   if (ok) {
     homeStatus.textContent = "Perfil salvo.";
     leaveProfile();
   } else
     status.textContent =
       "Perfil aplicado nesta sessão. O armazenamento local está indisponível; baixe o perfil para conservar as escolhas.";
 });
 atelier.querySelector("[data-p-export]").addEventListener("click", () => {
   const url = URL.createObjectURL(new Blob([exportProfile(profile)], { type: "application/json" }));
   const a = document.createElement("a");
   a.href = url;
   a.download = "intuicao-perfil.json";
   a.click();
   setTimeout(() => URL.revokeObjectURL(url), 1000);
   status.textContent = "Arquivo de perfil solicitado para download.";
 });
 atelier.querySelector("[data-p-import]").addEventListener("change", async (e) => {
   const file = e.target.files?.[0];
   if (!file) return;
   const generation = editGeneration;
   try {
     if (file.size > 64000) throw new Error();
     const next = parseProfile(await file.text());
     if (!editOpen || generation !== editGeneration) return;
     draft = next;
     loadDraft();
     status.textContent = "Perfil carregado na prévia. Salve para aplicar suas escolhas.";
   } catch {
     if (editOpen && generation === editGeneration)
       status.textContent = "Arquivo de perfil inválido. Nenhuma escolha salva foi alterada.";
   } finally {
     e.target.value = "";
   }
 });
 function openShare(url, trigger) {
   shareTrigger = trigger;
   shareUrl = url;
   share.querySelector("[data-p-url]").value = url;
   share.querySelector("[data-p-share-status]").textContent = "";
   share.showModal();
   share.querySelector("[data-p-copy]").focus();
 }
 root
   .querySelector("[data-p-share]")
   .addEventListener("click", (e) => openShare(dailyPublicLink(), e.currentTarget));shortcuts
  .querySelector("[data-p-share-short]")
  .addEventListener("click", (e) => openShare(dailyPublicLink(), e.currentTarget));
 share.querySelector("[data-p-copy]").addEventListener("click", async () => {
   const s = share.querySelector("[data-p-share-status]");
   try {
     await navigator.clipboard.writeText(shareUrl);
     s.textContent = "Link copiado! Agora você pode enviá-lo a um amigo.";
   } catch {
     const field = share.querySelector("[data-p-url]");
     field.focus();
     field.select();
     s.textContent = "Selecione e copie o endereço manualmente.";
   }
 });
 share
   .querySelectorAll("[data-p-close]")
   .forEach((b) => b.addEventListener("click", () => share.close()));share.addEventListener("close", () => shareTrigger?.focus({ preventScroll: true }));
 function refresh() {
   const nextProfile = isProfilePage(location.href) && !nav.hidden;
   const nextEdit = nextProfile && new URL(location.href).searchParams.get("edit") === "1";
   const isMesa =
     !nextProfile &&
     !categories.hidden &&
     !nav.hidden &&
     mesa?.getAttribute("aria-pressed") === "true";
   root.hidden = !isMesa;
   shortcuts.hidden = !isMesa;
   profileHome.hidden = !nextProfile || nextEdit;
   atelier.hidden = !nextEdit;
   if (nextEdit && !editOpen) {
     editOpen = true;
     editGeneration++;
     returning = false;
     draft = { ...profile };
     loadDraft();
     heading.textContent = hasProfile ? "Editar meu perfil" : "Criar meu perfil";
     status.textContent = "";
     window.scrollTo({ top: 0, behavior: "instant" });
     heading.focus({ preventScroll: true });
   }
   if (!nextEdit && editOpen) {
     editOpen = false;
     editGeneration++;
     returning = false;
     draft = { ...profile };
     if (nextProfile) {
       renderSaved();
       window.scrollTo({ top: 0, behavior: "instant" });
       profileHome.querySelector("[data-p-edit]")?.focus({ preventScroll: true });
     }
   }
   if (nextProfile && !profileOpen && !nextEdit) {
     renderSaved();
     window.scrollTo({ top: 0, behavior: "instant" });
   }
   profileOpen = nextProfile;
   if (isMesa) {
     const link = root.querySelector("[data-p-daily]");
     const date = new Date();
     const d =
       resolveCampaignDaily("light", civilDay("light", date), lightLevels) ??
       dailyChallenge("light", date, lightLevels.length);
     link.href = lightPhaseShareUrl(location.href, lightLevels[d.index].id, d.day);
   }
 }
 if (isProfilePage(location.href) && new URL(location.href).searchParams.has("mesa"))
   history.replaceState(
     history.state,
     "",
     profilePageUrl(location.href, new URL(location.href).searchParams.get("edit") === "1"),
   );
 renderSaved();refresh();
 new MutationObserver(refresh).observe(categories, {
   subtree: true,
   attributes: true,
   attributeFilter: ["hidden", "aria-pressed"],
 });
 new MutationObserver(refresh).observe(nav, { attributes: true, attributeFilter: ["hidden"] });
 new MutationObserver(refresh).observe(document.body, {
   attributes: true,
   attributeFilter: ["data-main-page"],
 });
 window.addEventListener("popstate", refresh);window.addEventListener("intuicao:profile-route", refresh);
 window.addEventListener("storage", (e) => {
   if (e.key === PROFILE_KEY) {
     profile = readProfile(storage);
     hasProfile = e.newValue !== null;
     renderSaved();
   }
 });
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", mount, { once: true });
  else mount();
}
