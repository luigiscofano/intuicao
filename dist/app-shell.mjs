// A navegação reaproveita os controles e as rotas atuais, mantendo os mesmos saves.
const dock=document.createElement('nav');
dock.className='app-dock';dock.setAttribute('aria-label','Navegação do aplicativo');
const icon = path => '<svg viewBox="0 0 24 24" aria-hidden="true">'+path+'</svg>';
const buttons=[
 ['jogos','Jogos',icon('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>')],
 ['mesa','Minha mesa',icon('<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z"/>')],
 ['offline','Aplicativo',icon('<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M12 6v9m-4-4 4 4 4-4"/>')],
 ['config','Ajustes',icon('<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/>')]
];
dock.innerHTML=buttons.map(([id,label,svg])=>'<button type="button" data-app-tab="'+id+'" aria-pressed="false">'+svg+'<span>'+label+'</span></button>').join('');
document.body.append(dock);
const dialog=document.createElement('dialog');dialog.className='app-install-dialog';
dialog.setAttribute('aria-labelledby','app-install-title');
dialog.innerHTML='<img src="app-icons/icon-192.png" alt=""><h2 id="app-install-title">Intuição no seu aparelho</h2><p id="app-offline-status" role="status">Verificando a preparação dos jogos offline…</p><p id="app-install-text">No iPhone: abra no Safari, toque em Compartilhar e em Adicionar à Tela de Início. No Android: use a opção de instalar no menu do navegador.</p><button type="button" id="app-install-action" hidden>Instalar aplicativo</button> <button type="button" id="app-install-close">Fechar</button>';
document.body.append(dialog);
let installPrompt=null;
const installAction=dialog.querySelector('#app-install-action');
const status=dialog.querySelector('#app-offline-status');
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
if(standalone || new URL(location.href).searchParams.get('app')==='1') document.body.classList.add('app-mode');
if(standalone) dialog.querySelector('#app-install-text').textContent='Você está usando a versão instalada do Intuição.';
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;installAction.hidden=false;});
window.addEventListener('appinstalled',()=>{installPrompt=null;installAction.hidden=true;dialog.querySelector('#app-install-text').textContent='O aplicativo foi instalado!';});
installAction.addEventListener('click',async()=>{if(!installPrompt)return;await installPrompt.prompt(); await installPrompt.userChoice;installPrompt=null;installAction.hidden=true;});
dialog.querySelector('#app-install-close').addEventListener('click',()=>dialog.close());
const preferences = document.getElementById('preferences-dialog');
if(preferences) {
 const entry=document.createElement('button');
 entry.type='button';entry.textContent='Instalação e modo offline';entry.className='app-install-entry';
 entry.addEventListener('click',()=>{preferences.close();dialog.showModal();});
 preferences.append(entry);
}
function refreshNav(){
 const mesa=['favorites','recent'].includes(new URL(location.href).searchParams.get('mesa'));
 dock.querySelector('[data-app-tab=jogos]').setAttribute('aria-pressed',String(!mesa));
 dock.querySelector('[data-app-tab=mesa]').setAttribute('aria-pressed',String(mesa));
}
dock.addEventListener('click',event=>{
 const tab=event.target.closest('[data-app-tab]')?.dataset.appTab;
 if(tab==='jogos') document.querySelector('[data-category=""]')?.click();
 if(tab==='mesa') document.querySelector('[data-mesa]')?.click();
 if(tab==='config') document.getElementById('preferences-open')?.click();
 if(tab==='offline') dialog.showModal();
 refreshNav();
});
new MutationObserver(refreshNav).observe(document.getElementById('categories'),{subtree:true,attributes:true,attributeFilter:['aria-pressed']});
window.addEventListener('popstate',refreshNav);refreshNav();
// Uma instalação nova abre o cais do catálogo; rotas de jogo e restauração de histórico continuam intactas.
const initialRoute=new URL(location.href).searchParams;
if(initialRoute.get('app')==='1'&&!initialRoute.has('game')&&!initialRoute.has('category')&&!initialRoute.has('mesa')&&!history.state?.intuicaoLibraryPosition){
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
