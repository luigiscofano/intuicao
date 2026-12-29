import { installMainSwipe } from "./main-page-swipe.mjs";
// A navegação reaproveita os controles e as rotas atuais, mantendo os mesmos saves.
const dock=document.createElement('nav');
dock.className='app-dock';dock.setAttribute('aria-label','Navegação do aplicativo');
const icon = path => '<svg viewBox="0 0 24 24" aria-hidden="true">'+path+'</svg>';
const buttons=[
 ['jogos','Jogos',icon('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>')],
 ['mesa','Minha mesa',icon('<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z"/>')],
 ['profile','Perfil',icon('<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2Z"/>')],
 ['offline','Aplicativo',icon('<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M12 6v9m-4-4 4 4 4-4"/>')],
 ['config','Ajustes',icon('<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/>')]
];
dock.innerHTML=buttons.map(([id,label,svg])=>'<button type="button" data-app-tab="'+id+'" aria-pressed="false">'+svg+'<span>'+label+'</span></button>').join('');
document.querySelector('body > header').after(dock);
const installPage=document.createElement('section');
installPage.id='app-install-page';installPage.className='app-top-page app-install-page';
installPage.hidden=true;installPage.setAttribute('aria-labelledby','app-install-title');
installPage.innerHTML='<div class="app-install-card"><img src="app-icons/icon-192.png" alt=""><h2 id="app-install-title" tabindex="-1">Intuição no seu aparelho</h2><p id="app-offline-status" role="status">Verificando a preparação dos jogos offline…</p><p id="app-install-text">No iPhone: abra no Safari, toque em Compartilhar e em Adicionar à Tela de Início. No Android: use a opção de instalar no menu do navegador.</p><button type="button" id="app-install-action" hidden>Instalar aplicativo</button><button type="button" id="app-install-close">Voltar aos jogos</button></div>';
document.getElementById('main').append(installPage);
let installPrompt=null;
const installAction=installPage.querySelector('#app-install-action');
const status=installPage.querySelector('#app-offline-status');
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
if(standalone || new URL(location.href).searchParams.get('app')==='1') document.body.classList.add('app-mode');
if(standalone) installPage.querySelector('#app-install-text').textContent='Você está usando a versão instalada do Intuição.';
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;installAction.hidden=false;});
window.addEventListener('appinstalled',()=>{installPrompt=null;installAction.hidden=true;installPage.querySelector('#app-install-text').textContent='O aplicativo foi instalado!';});
installAction.addEventListener('click',async()=>{if(!installPrompt)return;await installPrompt.prompt(); await installPrompt.userChoice;installPrompt=null;installAction.hidden=true;});
const preferences=document.getElementById('preferences-page');
if(preferences) {
 const entry=document.createElement('button');
 entry.type='button';entry.textContent='Instalação e modo offline';entry.className='app-install-entry';
 entry.addEventListener('click',()=>navigateTab('offline'));
 preferences.append(entry);
}
const library=document.querySelector('#main > .games');
const main=document.getElementById('main');
const tabOrder=buttons.map(([id])=>id);
function currentTab(){
 if(library.hidden||new URL(location.href).searchParams.has('game')) return null;
 const params=new URL(location.href).searchParams;
 if(params.get('screen')==='profile')return 'profile';
 if(params.get('screen')==='settings')return 'config';
 if(params.get('screen')==='app')return 'offline';
 return ['favorites','recent'].includes(params.get('mesa'))?'mesa':'jogos';
}
function refreshNav(){
 const tab=currentTab();
 document.body.dataset.mainPage=tab||'game';
 installPage.hidden=tab!=='offline';
 if(preferences)preferences.hidden=tab!=='config';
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
 if(tab==='config'||tab==='offline'||tab==='profile'){
  if(library.hidden)return;
  const url=new URL(location.href);
  const mesaFilter=url.searchParams.get('mesa');
  for(const key of ['game','category','mesa','dia','fase','screen','edit'])url.searchParams.delete(key);
  url.searchParams.set('screen',tab==='config'?'settings':tab==='profile'?'profile':'app');
  history.pushState({intuicaoMesaFilter:['favorites','recent'].includes(mesaFilter)?mesaFilter:history.state?.intuicaoMesaFilter},'',url);
 }
 refreshNav();
 window.dispatchEvent(new Event('intuicao:profile-route'));
 window.scrollTo({top:0,behavior:'instant'});
 if(focus){
  const heading=tab==='config'?document.getElementById('preferences-title'):tab==='offline'?document.getElementById('app-install-title'):tab==='profile'?document.getElementById('v8-profile-title'):document.getElementById('category-title');
  heading?.setAttribute('tabindex','-1'); heading?.focus({preventScroll:true});
 }
}
dock.addEventListener('click',event=>navigateTab(event.target.closest('[data-app-tab]')?.dataset.appTab));
installPage.querySelector('#app-install-close').addEventListener('click',()=>navigateTab('jogos'));
window.addEventListener('intuicao:navigate-main',event=>navigateTab(event.detail));
new MutationObserver(refreshNav).observe(document.getElementById('categories'),{subtree:true,attributes:true,attributeFilter:['aria-pressed','hidden']});
new MutationObserver(refreshNav).observe(library,{attributes:true,attributeFilter:['hidden']});
window.addEventListener('popstate',refreshNav);window.addEventListener('intuicao:profile-route',refreshNav);refreshNav();
installMainSwipe(main,{currentTab,navigateTab:tab=>navigateTab(tab,{focus:false}),tabOrder});
// Uma instalação nova abre o cais do catálogo; rotas de jogo e restauração de histórico continuam intactas.
const initialRoute=new URL(location.href).searchParams;
if(initialRoute.get('app')==='1'&&!initialRoute.has('game')&&!initialRoute.has('category')&&!initialRoute.has('mesa')&&!initialRoute.has('screen')&&!history.state?.intuicaoLibraryPosition){
 const top=()=>requestAnimationFrame(()=>window.scrollTo({top:0,behavior:'instant'}));
 if(document.readyState==='complete') top(); else window.addEventListener('load',top,{once:true});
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
