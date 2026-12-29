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
  const bytes=fs.readFileSync(path.join(root,icon.src.split("?")[0]));
  const [w,h]=icon.sizes.split('x').map(Number);
  assert.equal(bytes.readUInt32BE(16),w);assert.equal(bytes.readUInt32BE(20),h);
  assert.equal(bytes[25],2,"PNG RGB opaco, sem cantos transparentes");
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

test('os quinze emblemas V4 históricos e os V7 aprovados são preservados e entram no cache offline',()=>{
 const {createHash}=require('node:crypto');
 const expected={
  "acorde.svg": "fbf87f984eb98bc09899c278f16bb124ff08bfc1addfdd375612221b48f9df64",
  "broto.svg": "fc9fd00d06440055d1db144e59e945b0e2380e36b6047e47d4fb4c26e3c6011c",
  "cerco.svg": "95234c67ae25664b6dd3140b7f2c0642922e6c3918ab21063b19b39c950757f4",
  "cut.svg": "45506f7820d2a437db639ec42b06eec2f2c74b79f81ee26093dbd4847e592abb",
  "desvio.svg": "9f59e4efb90bca1ae5f55d58ecd93e7f7889178d9d4d961473d55b90a1db4564",
  "estalo.svg": "e0d7ebcd1d56111d3e1b817eeea44a649e6605cbff865158564d088d075d0d73",
  "foz.svg": "163601ff81ece5c1de3407edc99194cbe8148a44e6a0288c16e873fe78b076be",
  "light.svg": "99979ea1e6d25b13448f25ec1a7f75eb1b9aca93b0332188a1c7d93121228d40",
  "mosaico.svg": "18df0df8283bf202c314ac077d65ff350af92aaa031dadfc4ccbf562017224be",
  "pacto.svg": "f1f154e9cc7de5088a55a171ba256f54da794d19ab520a4719a665633d160145",
  "quinhao.svg": "b8ee118cca280736b398f6f301c0c08b4c72c84a1b9e3cc92382285792132cce",
  "refugio.svg": "7f106a2f2baa1ca626eb7af620a4161abfbbf17d0be9f0372f8c32b9c04a240d",
  "renovo.svg": "3361dcc74730ba21dd32ea8b570d09afb28845296af9f2c4c4587393bd39e379",
  "repasse.svg": "bc8c5f6971d4bc8e3f180fcf148a9cd0e354d4f65664438d1ee429fe1aea03b6",
  "sintonia.svg": "3c25c6adcd1e61c38297d3c70094caf884c74cd2588fc61630f137c0af0b552a"
};
 const artRoot='platform-assets/game-emblems-v7/';
 const historicalRoot='platform-assets/game-emblems-v4/';
 const expectedV7={
  "acorde.svg": "3dea87d93d74e29b819362a220abc399a0040c4ed8287995898c526250b49e6a",
  "broto.svg": "d7f1af4cf14039daf0cb17f5ae6ceef8f94e5dacae8a528fed9278d6ce992535",
  "cerco.svg": "50eab59933c67b1870b728519f00edf6d23bbab1ff66f58f0d95636dd8fa4737",
  "cut.svg": "b965983a8dba5352b83006fbb018aae745aba00a4561ef786c35eda631299c4e",
  "desvio.svg": "9a53a8e545d2ad47c894452b3c718be16e8d07efc8b21e728057ac741d816226",
  "estalo.svg": "e0d7ebcd1d56111d3e1b817eeea44a649e6605cbff865158564d088d075d0d73",
  "foz.svg": "402e6f410f456b83ea79ca494837f9d84d855a366ebb002d114763782142fca0",
  "light.svg": "e05470e51ade082c21986a02e7edc852173bf71bcb11d9a66d8b28c85cce2d9f",
  "mosaico.svg": "b50d5afd813c2ec118fa8b3b2b80765195978767838ac8d9b36ea141959bb2f9",
  "pacto.svg": "f1f154e9cc7de5088a55a171ba256f54da794d19ab520a4719a665633d160145",
  "quinhao.svg": "b8ee118cca280736b398f6f301c0c08b4c72c84a1b9e3cc92382285792132cce",
  "refugio.svg": "97b14a08e37fc98fe63b200343a0c93b908d765de345ec2e55bd82e083c73cdc",
  "renovo.svg": "d6bc6f3a610612efe4b23ba459b96aa1cf7861f2036dfa173321e93b056a01e4",
  "repasse.svg": "29c61418711f88b13cb19fe2502a0b135e9d129f2d45b7de6fd40e1bd8fa6857",
  "sintonia.svg": "899766adcb40419a1deb0691403c741fe36052433b89ee92f5ba7d1363cd331b"
};
 const files=fs.readdirSync(path.join(root,artRoot)).filter(file=>file.endsWith('.svg')).sort();
 assert.deepEqual(files,Object.keys(expected).sort());
 const css=read('design-v2.css');
 for(const file of files){
  const oldHash=createHash('sha256').update(fs.readFileSync(path.join(root,historicalRoot,file))).digest('hex');
  const newHash=createHash('sha256').update(fs.readFileSync(path.join(root,artRoot,file))).digest('hex');
  assert.equal(oldHash,expected[file],file);
  assert.equal(newHash,expectedV7[file],file);
  if(['pacto.svg','quinhao.svg','estalo.svg'].includes(file))assert.equal(newHash,oldHash,file);
  else assert.notEqual(newHash,oldHash,file);
  assert(css.includes(artRoot+file),file);
  assert(read('app-cache-list.js').includes(artRoot+file),file);
 }

});

test('quatro destinos, atualização de rotas antigas e instalação nos Ajustes',()=>{
 const js=read('app-shell.mjs');
 assert.deepEqual([...js.matchAll(/^ \['([^']+)','([^']+)'/gm)].map(m=>m[1]),['jogos','mesa','profile','config']);
 assert(!js.includes('app-install-page'));
 assert(js.includes("['app','offline'].includes(url.searchParams.get('screen'))"));
 assert(js.includes("history.replaceState(history.state,'',url)"));
 assert(js.includes('preferences?.append(offlinePanel)'));
 const css=read('app-shell.css');
 assert(!css.includes('repeat(5,minmax(0,1fr))'));
 assert(css.includes('repeat(4,minmax(0,1fr))'));
});

test('a superfície superior instalada compartilha cor opaca com o tema nativo',()=>{
 const manifest=JSON.parse(read('manifest.webmanifest'));
 assert.equal(manifest.theme_color,'#fffdf5');
 assert(read('index.html').includes('name="theme-color" content="#fffdf5"'));
 assert(read('index.html').includes('name="apple-mobile-web-app-status-bar-style" content="default"'));
 const css=read('app-shell.css');
 assert(css.includes('padding-top:env(safe-area-inset-top,0px)'));
 assert(css.includes('background:#fffdf5'));
 assert(css.includes('backdrop-filter:none'));
 assert(css.includes('transform:none'));
});
