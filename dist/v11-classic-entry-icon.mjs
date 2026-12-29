// Reaproveita os pictogramas lineares antigos apenas na abertura dos jogos.
import { GAME_NAV_ICONS } from './game-nav-icons.mjs';
const titleSelector='#selection-title,#collection-title,#s-selection-title,#r-selection-title,#lg-selection-title,#b-selection-title,#ce-selection-title,#nv-selection-title';
const missingMission={light:'Conduza os raios de luz aos alvos.',cut:'Ajuste o corte até atingir a proporção pedida.'};
function makeIcon(doc,game){
  const svg=doc.createElementNS('http://www.w3.org/2000/svg','svg');
  for(const [key,value] of Object.entries({viewBox:'0 0 32 32',fill:'none',stroke:'currentColor','stroke-width':'1.7','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',focusable:'false'})) svg.setAttribute(key,value);
  svg.classList.add('v11-classic-entry-mark');
  svg.innerHTML=GAME_NAV_ICONS[game];svg.dataset.iconGame=game;
  return svg;
}
function decorate(root,game){
  if(!Object.hasOwn(GAME_NAV_ICONS,game))return;
  const title=root.querySelector(titleSelector);if(!title)return;
  const doc=root.ownerDocument;
  let row=title.closest('.nv-selection-heading,.logic-selection-heading,.v11-classic-entry-heading');
  if(!row){
    const before=title.previousElementSibling,after=title.nextElementSibling;
    const eyebrow=before?.matches('p.eyebrow')?before:null;
    const mission=after?.matches('p:not([id]):not([role])')?after:null;
    row=doc.createElement('div');row.className='v11-classic-entry-heading';
    const copy=doc.createElement('div');copy.className='v11-classic-entry-copy';
    (eyebrow||title).before(row);row.append(copy);
    if(eyebrow)copy.append(eyebrow);copy.append(title);if(mission)copy.append(mission);
  }
  row.classList.add('v11-classic-entry-heading');
  const copy=title.parentElement;copy.classList.add('v11-classic-entry-copy');
  const native=row.querySelector(':scope > svg.nv-game-icon');
  if(native){native.classList.add('v11-classic-entry-mark');native.dataset.iconGame=game;}
  else{
    let svg=row.querySelector(':scope > svg.v11-classic-entry-mark');
    if(!svg||svg.dataset.iconGame!==game){svg?.remove();row.prepend(makeIcon(doc,game));}
  }
  if(missingMission[game]){
    let p=copy.querySelector('.v11-original-mission');
    if(!p){p=doc.createElement('p');p.className='v11-original-mission';copy.append(p);}
    if(p.textContent!==missingMission[game])p.textContent=missingMission[game];
  }
}
const main=document.getElementById('main');let queued=false;
function render(){
  queued=false;const game=new URL(location.href).searchParams.get('game');if(!game)return;
  for(const root of main?.querySelectorAll('.level-screen')||[])if(!root.closest('[hidden]'))decorate(root,game);
}
function schedule(){if(!queued){queued=true;requestAnimationFrame(render);}}
if(main){
  new MutationObserver(schedule).observe(main,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
  window.addEventListener('popstate',schedule);schedule();
}
