// Camada de apresentação V5. Reutiliza as fases e os controles nativos: não lê nem grava saves.
const CAMPAIGNS = new Set(['light','cut','pacto','sintonia','repasse','foz','refugio','renovo']);
const DUELS = new Set(['desvio','broto','cerco','mosaico','quinhao','estalo','acorde']);
const TILE = '.level-tile, .logic-level';
const GROUP = '.level-group, .logic-level-grid';
const STATE = new Map();

function element(doc, tag, className, text = '') {
  const node = doc.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}
function setText(node, value) { if (node.textContent !== value) node.textContent = value; }
function isCompleted(tile) {
  return tile.classList.contains('done') || tile.classList.contains('completed');
}
export function phaseNumber(tile) {
  return Number((tile.getAttribute('aria-label') || '').match(/(?:Nível|Fase)\s+(\d+)/i)?.[1] || tile.querySelector('strong,span')?.textContent || 0);
}
function selectedGame(root, win) {
  return root.dataset.presentationGame || new URL(win.location.href).searchParams.get('game');
}
function groupEntries(root) {
  return Array.from(root.querySelectorAll(GROUP)).map(grid => {
    const tiles = Array.from(grid.querySelectorAll(TILE));
    const heading = grid.previousElementSibling;
    if (!tiles.length || !heading?.matches('.stage-heading,.logic-tier-heading')) return null;
    // O conteúdo original do título define a dificuldade/faixa. Não dividimos números artificialmente.
    const title = Array.from(heading.childNodes).filter(n=>!n.classList?.contains('v5-group-toggle')).map(n=>n.textContent).join(' ').trim();
    const name = title.replace(/^\d+\s*·\s*/, '').replace(/\s*·\s*\d+[–-]\d+\s*$/, '').replace(/\s+Níveis\s+\d+[–-]\d+\s*$/,'').replace(/\s*\d+\s*\/\s*\d+\s*$/, '').trim();
    return {grid,heading,tiles,name:name || title, key:tiles.map(phaseNumber).join('-')};
  }).filter(Boolean);
}
function addGroupControls(doc, entries, state) {
  for (const item of entries) {
    let button = item.heading.querySelector(':scope > .v5-group-toggle');
    if (!button) {
      button = element(doc,'button','v5-group-toggle');
      button.type='button';
      item.heading.append(button);
    }
    const done = item.tiles.filter(isCompleted).length;
    const open = state.open.has(item.key);
    const visible = state.filter === 'all' || state.filter === item.key;
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', (open?'Recolher ':'Expandir ') + item.name + ', ' + done + ' de ' + item.tiles.length + ' concluídas');
    setText(button, done + '/' + item.tiles.length + (open?'  −':'  +'));
    button.onclick = () => {
      if (state.open.has(item.key)) state.open.delete(item.key); else state.open.add(item.key);
      state.refresh();
    };
    item.grid.classList.toggle('v5-collapsed',!open);
    item.grid.classList.toggle('v5-filtered',!visible);
    item.heading.classList.toggle('v5-filtered',!visible);
    const section=item.grid.parentElement;
    if(section.matches('.logic-tier,.pacto-stage,.s-chapter,.r-chapter')) {
      section.classList.toggle('v5-filtered',!visible);
      section.classList.add('v5-level-band');
    }
    item.heading.classList.add('v5-band-heading');
    item.grid.classList.add('v5-level-grid');
  }
}
function createOverview(root) {
  const doc=root.ownerDocument;
  const overview=element(doc,'section','v5-campaign-overview');
  overview.setAttribute('aria-label','Seu caminho na campanha');
  overview.innerHTML='<div class="v5-overview-label"><span>CAMPANHA</span><strong data-v5-count></strong></div><progress class="v5-campaign-bar" aria-label="Progresso da campanha"></progress><p class="v5-overview-copy" data-v5-copy></p><button type="button" class="primary v5-next-phase"></button><form class="v5-direct-form" aria-label="Abrir uma fase pelo número"><label>Ir à fase <input type="number" min="1" step="1" inputmode="numeric" required aria-label="Número da fase"></label><button type="submit" class="v5-direct-button">Abrir <span aria-hidden="true">→</span></button><p role="status" class="v5-direct-message"></p></form>';
  return overview;
}
function createNavigator(doc) {
  const navigator=element(doc,'div','v5-level-navigator');
  navigator.innerHTML='<div class="v5-navigator-row"><strong>Escolha a dificuldade</strong><button type="button" class="v5-expand-all"></button></div><div class="v5-difficulty-filters" role="group" aria-label="Filtrar níveis por dificuldade"></div><p class="v5-filter-caption" role="status"></p>';
  return navigator;
}
// Recolhe apenas atalhos opcionais; seus controles e mensagens continuam no documento.
function compactSelectionOptions(doc, parent, key, label, nodes) {
  let details=parent.querySelector(':scope > .'+key);
  if(!details){
    details=element(doc,'details',key);
    details.append(element(doc,'summary','',label));
    parent.insertBefore(details,nodes[0]);
  }
  for(const node of nodes)if(node&&node.parentElement!==details)details.append(node);
}
function enhanceRuleDisclosure(root) {
  const block=root.querySelector(':scope > [data-selection-section="rules"]');
  if(!block)return;
  const original=block.querySelector(':scope > #selection-rules,:scope > .logic-rules,:scope > .nv-rules,:scope > .rules-preview');
  if(!original)return;
  original.classList.add('v5-rule-content');
  let header=block.querySelector(':scope > .v5-rule-header');
  if(!header){
    header=element(root.ownerDocument,'button','v5-rule-header','Como jogar  +');
    header.type='button';header.setAttribute('aria-expanded','false');
    block.prepend(header);block.classList.add('v5-rule-closed');
  }
  header.onclick=()=>{
    const closed=block.classList.toggle('v5-rule-closed');
    header.setAttribute('aria-expanded',String(!closed));setText(header,closed?'Como jogar  +':'Como jogar  −');
  };
}
export function enhanceCampaign(root) {
  const doc=root.ownerDocument;
  const entries=groupEntries(root);
  if (!entries.length) return;
  const tiles=entries.flatMap(item=>item.tiles).sort((a,b)=>phaseNumber(a)-phaseNumber(b));
  const done=tiles.filter(isCompleted).length;
  const next=tiles.find(tile=>!isCompleted(tile)) || tiles[0];
  const signature=entries.map(e=>e.key).join(';');
  // A seleção nativa pode recriar seu DOM; manter apenas a preferência visual na sessão.
  const stateKey=root.dataset.presentationGame||root.id;
  let state=STATE.get(stateKey);
  if(!state || state.signature!==signature){
    const first=entries.find(item=>item.tiles.includes(next));
    state={signature,filter:'all',open:new Set(first?[first.key]:[]),initialized:false};
    STATE.set(stateKey,state);
  }
  // Se o motor recriou os botões, mantém a apresentação atual, mas os atalhos usam os botões novos.
  let overview=root.querySelector(':scope > .v5-campaign-overview');
  if(!overview){
    overview=createOverview(root);
    const anchor=root.querySelector(':scope > .campaign-progress,:scope > [data-selection-section="rules"]');
    root.insertBefore(overview,anchor);
  }
  setText(overview.querySelector('[data-v5-count]'),done+' de '+tiles.length+' concluídas');
  const progress=overview.querySelector('progress');
  progress.max=tiles.length;progress.value=done;
  setText(overview.querySelector('[data-v5-copy]'),done===tiles.length?'Campanha completa! Volte a qualquer desafio.':done===0?'Comece pelo primeiro desafio. Você pode escolher qualquer fase.':'Sua próxima fase ainda não concluída está pronta.');
  const cta=overview.querySelector('.v5-next-phase');
  setText(cta,(done===tiles.length?'Rever fase ':'Jogar fase ')+phaseNumber(next)+'  →');
  cta.onclick=()=>next.click();
  // O controle nativo de Reflexos continua visível e funcional dentro da abertura.
  // Não duplicar o CTA quando os dois apontam para a mesma fase.
  const originalFirst=root.querySelector('#light-first-phase');
  if(originalFirst && !originalFirst.hidden && originalFirst.parentElement!==overview) overview.insertBefore(originalFirst,cta);
  const reuseFirst=originalFirst && !originalFirst.hidden && phaseNumber(next)===1;
  cta.classList.toggle('v5-duplicate-cta',Boolean(reuseFirst));
  if(originalFirst)originalFirst.classList.toggle('v5-native-next',Boolean(reuseFirst));
  const form=overview.querySelector('form'), input=form.querySelector('input');
  compactSelectionOptions(doc,overview,'v8-phase-direct','Ir à fase pelo número',[form]);
  input.max=Math.max(...tiles.map(phaseNumber));
  input.min=Math.min(...tiles.map(phaseNumber));
  input.placeholder=input.min+"–"+input.max;
  form.onsubmit=event=>{
    event.preventDefault();
    const target=tiles.find(tile=>phaseNumber(tile)===Number(input.value));
    if(target)target.click();
    else setText(form.querySelector('.v5-direct-message'),'Escolha uma fase disponível na campanha.');
  };
  const levelSection=root.querySelector('[data-selection-section="levels"]');
  if(!levelSection) return;
  let navigator=levelSection.querySelector(':scope > .v5-level-navigator');
  if(!navigator) {
    navigator=createNavigator(doc);
    levelSection.insertBefore(navigator,levelSection.querySelector('.selection-section-title')?.nextSibling||levelSection.firstChild);
  }
  const filters=navigator.querySelector('.v5-difficulty-filters');
  compactSelectionOptions(doc,navigator,'v8-difficulty-disclosure','Filtrar dificuldades',[navigator.querySelector('.v5-navigator-row'),filters,navigator.querySelector('.v5-filter-caption')]);
  if(filters.dataset.signature!==signature){
    filters.replaceChildren();
    const options=[['all','Todas'],...entries.map(item=>[item.key,item.name])];
    for(const [key,name] of options) {
      const button=element(doc,'button','v5-filter-button',name);
      button.type='button';button.dataset.v5Filter=key;filters.append(button);
    }
    filters.dataset.signature=signature;
  }
  state.refresh=()=>{
    for(const button of filters.querySelectorAll('button')){
      button.setAttribute('aria-pressed',String(state.filter===button.dataset.v5Filter));
      button.onclick=()=>{
        state.filter=button.dataset.v5Filter;
        if(state.filter!=='all')state.open.add(state.filter);
        state.refresh();
      };
    }
    const allOpen=entries.every(item=>state.open.has(item.key));
    const expand=navigator.querySelector('.v5-expand-all');
    setText(expand,allOpen&&state.filter==='all'?'Recolher todas':'Expandir todas');
    expand.onclick=()=>{
      const collapse=entries.every(item=>state.open.has(item.key))&&state.filter==='all';
      state.filter='all';state.open=new Set(collapse?[]:entries.map(item=>item.key));state.refresh();
    };
    setText(navigator.querySelector('.v5-filter-caption'),state.filter==='all'?tiles.length+' fases disponíveis':(entries.find(e=>e.key===state.filter)?.tiles.length||0)+' fases nesta dificuldade');
    addGroupControls(doc,entries,state);
  };
  state.refresh();
  root.classList.add('v5-campaign-selection');
  enhanceRuleDisclosure(root);
}
export function enhanceDuel(root) {
  const doc=root.ownerDocument;
  const controls=root.querySelector('[data-selection-section="setup"], #ce-customize, .nv-preparation, .vs-map-setup, .b-map-setup');
  if(!controls)return;
  root.classList.add('v5-duel-selection');
  enhanceRuleDisclosure(root);
  controls.classList.add('v5-duel-setup');
  // Cerco e os outros jogos mantêm o próprio formulário, modo e retomada.
  const start=root.querySelector('#c-start-duel,#b-start,#ce-start,#nv-start');
  if(start)start.classList.add('v5-start-duel');
  const firstControl=controls.querySelector('select:not([hidden]),button:not([hidden]),summary');
  let guide=root.querySelector(':scope > .v5-duel-guide');
  if(!guide){
    guide=element(doc,'section','v5-duel-guide');
    guide.setAttribute('aria-label','Preparação da partida');
    guide.innerHTML='<div><span>DOIS JOGADORES</span><strong>Prepare sua partida</strong><p>Escolha entre as opções disponíveis neste jogo.</p></div><button type="button" class="primary v5-setup-shortcut">Configurar  →</button>';
    const anchor=root.querySelector(':scope > [data-selection-section="rules"],:scope > #ce-customize');
    root.insertBefore(guide,anchor);
  }
  // Quando o formulário já está à vista, o atalho repetido deixa de competir com Jogar.
  const usableForm=controls.tagName!=='DETAILS' && start && !start.closest('[hidden]') && !controls.closest('[hidden]');
  guide.querySelector('button').hidden=Boolean(usableForm);
  guide.querySelector('button').onclick=()=>{
    if(controls.tagName==='DETAILS')controls.open=true;
    controls.scrollIntoView({block:'start',behavior:'auto'});
    firstControl?.focus({preventScroll:true});
  };
}
export function initV5Selection(doc=globalThis.document,win=doc?.defaultView){
  const main=doc?.getElementById('main');if(!main||!win?.MutationObserver)return()=>{};
  let scheduled=false;
  const observer=new win.MutationObserver(()=>{if(!scheduled){scheduled=true;win.requestAnimationFrame(update);}});
  function update(){
    scheduled=false;observer.disconnect();
    for(const root of main.querySelectorAll('.level-screen.unified-selection')){
      if(root.closest('[hidden]'))continue;
      const game=selectedGame(root,win);
      if(CAMPAIGNS.has(game))enhanceCampaign(root);
      if(DUELS.has(game))enhanceDuel(root);
    }
    observer.observe(main,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','data-completion-state']});
  }
  update();win.addEventListener('popstate',update);
  return()=>{observer.disconnect();win.removeEventListener('popstate',update);};
}
if(typeof document!=='undefined')initV5Selection();
