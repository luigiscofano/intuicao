const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'../dist');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const noDevelopment=p=>!p.startsWith('development/');
test('manifest, entrada e quatro ícones com dimensões corretas',()=>{
 const manifest=JSON.parse(read('manifest.webmanifest'));
 assert.equal(manifest.display,'standalone');
 assert.equal(manifest.scope,'./');
 assert.equal(manifest.start_url,'./?app=1');
 const icons=[...manifest.icons,{src:'app-icons/icon-180.png',sizes:'180x180'}];
 assert(icons.some(icon=>icon.purpose==='maskable'));
 for(const icon of icons){
  const bytes=fs.readFileSync(path.join(root,icon.src));
  const [w,h]=icon.sizes.split('x').map(Number);
  assert.equal(bytes.readUInt32BE(16),w);assert.equal(bytes.readUInt32BE(20),h);
 }
 for(const src of ['manifest.webmanifest','app-shell.mjs','app-shell.css','app-icons/icon-180.png']) assert(read('index.html').includes(src));
});
test('catálogo com 15 jogos e motor original inalterado',()=>{
 const html=read('index.html');
 const cards=[...html.matchAll(/<button\s[^>]*data-(?:game|collection|sintonia|repasse|orbita|broto|cerco|logic|versus)="([^"]+)"/g)];
 assert.equal(cards.length,15);
 assert.equal(new Set(cards.map(m=>m[1])).size,15);
 assert(read('app-shell.mjs').includes("document.querySelector('[data-mesa]')?.click()"));
 assert(!/localStorage\.(?:clear|removeItem|setItem)/.test(read('app-shell.mjs')));
});
test('service worker: todos os arquivos presentes, instalação, fallback offline e isolamento de caches',async()=>{
 const entries=new Map(),listeners=new Map();
 const scope='https://example.test/intuicao-app/';
 const stores=new Map([['foreign-cache',new Map()]]);
 const cacheAPI={
  async open(name){if(!stores.has(name)) stores.set(name,new Map());const store=stores.get(name);
   return {async addAll(urls){for(let url of urls){
     const relative=new URL(url).pathname.slice(new URL(scope).pathname.length);
     assert(fs.existsSync(path.join(root,relative)),relative);
     store.set(url,'offline:'+relative);
   }},async match(req,{ignoreSearch}={}){let addr=typeof req==='string'?req:req.url; return store.get(ignoreSearch?addr.split('?')[0]:addr);}};},
  async keys(){return [...stores.keys()];}, async delete(name){return stores.delete(name);},
  async match(req,{cacheName}){return stores.get(cacheName)?.get(req);}
 };
 const context={URL,caches:cacheAPI,Response:{error:()=>'error'},fetch:async()=>{throw Error('offline');},self:{
 registration:{scope},clients:{claim:async()=>{}},skipWaiting:async()=>{},
 addEventListener:(key,fn)=>listeners.set(key,fn)
 }};
 context.importScripts=()=>vm.runInContext(read('app-cache-list.js'),context);
 vm.createContext(context);vm.runInContext(read('sw.js'),context);
 const files=context.self.APP_FILES;assert(files.length>=500);assert(files.every(noDevelopment));
 const dispatch=async(kind,req)=>{let pending;listeners.get(kind)({request:req,waitUntil:p=>pending=p,respondWith:p=>pending=p});return await pending;};
 await dispatch('install');
 const own=[...stores.keys()].find(k=>k.startsWith('intuicao-app-'));
 stores.set(own.replace(/-[^-]+$/,'-old'),new Map());
 await dispatch('activate');assert(stores.has('foreign-cache'));assert.equal(stores.size,2);
 assert.equal(await dispatch('fetch',{method:'GET',url:scope+'?app=1',mode:'navigate'}),'offline:index.html');
 assert.equal(await dispatch('fetch',{method:'GET',url:scope+'app.mjs?v=1',mode:'cors'}),'offline:app.mjs');
 assert.equal(await dispatch('fetch',{method:'POST',url:scope+'private'}),undefined);
 assert.equal(await dispatch('fetch',{method:'GET',url:'https://other.test/file',mode:'cors'}),undefined);
 assert.equal(await dispatch('fetch',{method:'GET',url:'https://example.test/other/file',mode:'cors'}),undefined);
});

test('todos os quinze jogos têm três regras rápidas sem trocar os motores',async()=>{
 const {QUICK_RULES}=await import('../dist/approved-game-shell.mjs');
 assert.deepEqual(Object.keys(QUICK_RULES).sort(),['light','cut','pacto','sintonia','repasse','foz','refugio','renovo','desvio','broto','cerco','mosaico','quinhao','estalo','acorde'].sort());
 for(const lines of Object.values(QUICK_RULES)) assert.equal(lines.length,3);
 assert(!read('design-v2.css').includes('preview-art'));
 assert(!read('app-shell.mjs').includes('proposta.html'));
});
