// Actual production handlers in the deterministic DOM harness; not browser/layout QA.
import assert from 'node:assert/strict';
import {host, store, $} from './direct-ui-harness.mjs';
import {initCollection} from '../dist/collection-ui.mjs';
import {SYMBOL_LEVELS} from '../dist/symbol-levels.mjs';
import {SYMBOL_CYCLE} from '../dist/direct-actions.mjs';
import {pactoPairs} from '../dist/achievements/approved-collection.mjs';
const saved = () => JSON.parse(store.get('intuicao.collection.v1'));
const unlocked = () => JSON.parse(store.get('intuicao.missions.v1') || '{"unlocked":{}}').unlocked;
let app = initCollection({hideOriginal(){}});
function start(game,index) { app.activate(game); host.querySelector(`[data-new-level="${index}"]`).click(); }
// Os jogos arquivados não abrem o painel nem inicializam uma partida.
for (const game of ['elo', 'prumo']) {
  assert.equal(app.activate(game), false);
  assert.equal(host.querySelector('[data-new-level]'), null);
}
start('pacto',0);
const level = SYMBOL_LEVELS.pacto[0];
const input = cell => $('c-board').querySelector(`[data-cell="${cell}"]`).dispatch('keydown',{key:String(SYMBOL_CYCLE.indexOf(level.solution[cell])+1)});
const values = () => saved().sessions[level.id].history.present.values;
const initial = pactoPairs(level,level.clues);
const missing = [...pactoPairs(level,level.solution)].filter(([key])=>!initial.has(key));
for(const symbol of [0,1,2,3]) {
  const [key] = missing.find(([,value])=>value===symbol);
  for(const cell of key.split(':').slice(0,2).map(Number)) if(values()[cell]<0) input(cell);
}
assert(!unlocked()['pacto-quartet'],'quartet must be followed by a win');
for(let cell=0;cell<64;cell++) if(values()[cell]<0) input(cell);
assert(unlocked()['pacto-quartet'],'human final edit awards automatic victory without extra confirmation');
store.delete('intuicao.missions.v1');
$('c-undo').click(); $('c-redo').click();
assert(!unlocked()['pacto-quartet'],'history replay cannot recreate pair observations');
$('c-confirm').click();
assert(!unlocked()['pacto-quartet'],'confirming replayed win cannot manufacture quartet');
app.hide(); app = initCollection({hideOriginal(){}}); start('pacto',0);
assert(!unlocked()['pacto-quartet'],'restoring solved board never awards quartet');
console.log('PASS approved collection UI: retirement guard, PACTO human auto-win, history and reload isolation.');
