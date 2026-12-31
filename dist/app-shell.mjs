import { installMainSwipe } from "./main-page-swipe.mjs";
import { installScrollBounce } from "./scroll-bounce.mjs";
import { createProgressPage } from "./progress-page.mjs";
installScrollBounce();
// A navegação reaproveita os controles e as rotas atuais, mantendo os mesmos saves.
const dock = document.createElement("nav");
dock.className='app-dock';dock.setAttribute("aria-label", "Navegação do aplicativo");
const icon = (path) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + path + "</svg>";
const buttons=[
 ['jogos','Jogos',icon('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>')],
 ['mesa','Minha mesa',icon('<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z"/>')],
 ['progress','Progresso',icon('<rect x="3" y="14" width="4" height="7" rx="1"/><rect x="10" y="10" width="4" height="11" rx="1"/><rect x="17" y="3" width="4" height="18" rx="1"/>')],
 ['profile','Perfil',icon('<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2Z"/>')],
 ['config','Ajustes',icon('<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/>')]
];
dock.innerHTML = buttons
  .map(
    ([id, label, svg]) =>
      '<button type="button" data-app-tab="' +
      id +
      '" aria-pressed="false">' +
      svg +
      "<span>" +
      label +
      "</span></button>",
  )
  .join("");
document.querySelector("body > header").after(dock);
// Instalação e disponibilidade offline pertencem aos Ajustes, não a outro destino.
const preferences = document.getElementById("preferences-page");
const offlinePanel = document.createElement("section");
offlinePanel.id = "app-offline-panel";
offlinePanel.setAttribute("aria-labelledby", "app-offline-title");
offlinePanel.innerHTML =
  '<h3 id="app-offline-title">Jogar sem internet</h3><p id="app-offline-status" role="status">Verificando a preparação dos jogos offline…</p><p id="app-install-text">No iPhone: abra no Safari, toque em Compartilhar e em Adicionar à Tela de Início. No Android: use a opção de instalar no menu do navegador.</p><button type="button" id="app-install-action" hidden>Instalar aplicativo</button>';
preferences?.append(offlinePanel);
let installPrompt=null;
let installed=false;
const installAction = offlinePanel.querySelector("#app-install-action");
const installText = offlinePanel.querySelector("#app-install-text");
const status = offlinePanel.querySelector("#app-offline-status");
const standaloneMode = matchMedia("(display-mode: standalone)");
const appPreview = new URL(location.href).searchParams.get("app") === "1";
const isInstalled = () =>
  installed || standaloneMode.matches || navigator.standalone === true || appPreview;
function refreshInstallation() {
  const standalone = isInstalled();
  document.body.classList.toggle("app-mode", standalone);
  installText.hidden = standalone;
  installAction.hidden = standalone || !installPrompt;
}
refreshInstallation();
standaloneMode.addEventListener?.("change", refreshInstallation);
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  if (!isInstalled()) {
    installPrompt = event;
    refreshInstallation();
  }
});
window.addEventListener("appinstalled", () => {
  installed = true;
  installPrompt = null;
  refreshInstallation();
});
installAction.addEventListener("click", async () => {
  if (!installPrompt || isInstalled()) return;
  await installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  refreshInstallation();
});
const library = document.querySelector("#main > .games");
const main = document.getElementById("main");
const progressPage = createProgressPage(main);
const tabOrder = buttons.map(([id]) => id);
function currentTab() {
  if (library.hidden || new URL(location.href).searchParams.has("game")) return null;
  const params = new URL(location.href).searchParams;
  if (params.get("screen") === "profile") return "profile";
  if (params.get("screen") === "progress") return "progress";
  if (params.get("screen") === "settings") return "config";

  return ["favorites", "recent"].includes(params.get("mesa")) ? "mesa" : "jogos";
}
function refreshNav(){
 // Links e histórico antigos passam a abrir Ajustes sem criar outra entrada.
 const url=new URL(location.href);
 if(!url.searchParams.has('game')&&['app','offline'].includes(url.searchParams.get('screen'))){
  url.searchParams.set('screen','settings');
  history.replaceState(history.state,'',url);
 }
 const tab=currentTab();
 document.body.dataset.mainPage=tab||'game';
 if(preferences)preferences.hidden=tab!=='config';
 progressPage.setActive(tab==='progress');
 for(const button of dock.querySelectorAll('[data-app-tab]')){
  const active=tab===button.dataset.appTab;
  button.setAttribute('aria-pressed',String(active));
  if(active)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
 }
 dock.hidden=!tab;
}
function navigateTab(tab,{focus=true}={}){
 if(!tabOrder.includes(tab)||currentTab()===tab)return;
 if(tab==='jogos') document.querySelector('[data-category=""]')?.click();
 if(tab==='mesa') document.querySelector('[data-mesa]')?.click();
 if(tab==='config'||tab==='profile'||tab==='progress'){
  if(library.hidden)return;
  const url=new URL(location.href);
  const mesaFilter=url.searchParams.get('mesa');
  for(const key of ['game','category','mesa','dia','fase','screen','edit'])url.searchParams.delete(key);
  url.searchParams.set('screen',tab==='config'?'settings':tab);
  history.pushState({intuicaoMesaFilter:['favorites','recent'].includes(mesaFilter)?mesaFilter:history.state?.intuicaoMesaFilter},'',url);
 }
 refreshNav();
 window.dispatchEvent(new Event('intuicao:profile-route'));
 window.scrollTo({top:0,behavior:'instant'});
 if(focus){
  const heading=tab==='config'?document.getElementById('preferences-title'):tab==='profile'?document.getElementById('v8-profile-title'):tab==='progress'?document.getElementById('progress-page-title'):document.getElementById('category-title');
  heading?.setAttribute('tabindex','-1'); heading?.focus({preventScroll:true});
 }
}
dock.addEventListener("click", (event) =>
  navigateTab(event.target.closest("[data-app-tab]")?.dataset.appTab),
);
window.addEventListener("intuicao:navigate-main", (event) => navigateTab(event.detail));
new MutationObserver(refreshNav).observe(document.getElementById("categories"), {
  subtree: true,
  attributes: true,
  attributeFilter: ["aria-pressed", "hidden"],
});
new MutationObserver(refreshNav).observe(library, {
  attributes: true,
  attributeFilter: ["hidden"],
});
window.addEventListener("popstate", refreshNav);window.addEventListener("intuicao:profile-route", refreshNav);refreshNav();
installMainSwipe(main, {
  currentTab,
  navigateTab: (tab) => navigateTab(tab, { focus: false }),
  tabOrder,
});
// Uma instalação nova abre o cais do catálogo; rotas de jogo e restauração de histórico continuam intactas.
const initialRoute = new URL(location.href).searchParams;
// A página direta não deve herdar a âncora vertical do catálogo recém-ocultado.
if (
  initialRoute.get("screen") === "progress" &&
  !initialRoute.has("game") &&
  performance.getEntriesByType("navigation")[0]?.type === "navigate"
) {
  const showTop = () => {
    if (currentTab() === "progress") window.scrollTo({ top: 0, behavior: "instant" });
  };
  showTop();
  requestAnimationFrame(showTop);
}
if (
  initialRoute.get("app") === "1" &&
  !initialRoute.has("game") &&
  !initialRoute.has("category") &&
  !initialRoute.has("mesa") &&
  !initialRoute.has("screen") &&
  !history.state?.intuicaoLibraryPosition
) {
  const top = () => requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "instant" }));
  if (document.readyState === "complete") top();
  else window.addEventListener("load", top, { once: true });
}
// O cache é local, versionado, não armazena nem modifica progresso pessoal.
if('serviceWorker' in navigator && window.isSecureContext){
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(async reg=>{
   const pending=reg.installing;
   if(pending) pending.addEventListener('statechange',()=>{
     if(pending.state==='redundant'&&!reg.active) status.textContent='O preparo offline não foi concluído. Reabra o aplicativo conectado à internet.';
   });
   await navigator.serviceWorker.ready;
   status.textContent='Jogos preparados para jogar sem internet neste aparelho.';
 }).catch(()=>{status.textContent='Não foi possível preparar o modo offline. Tente novamente conectado à internet.';});
}else status.textContent='A instalação e o acesso offline exigem HTTPS ou localhost.';
