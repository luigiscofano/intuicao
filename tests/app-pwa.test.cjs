const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "../dist");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const noDevelopment = (p) => !p.startsWith("development/");
test("manifest, entrada e quatro ícones com dimensões corretas", () => {
  const manifest = JSON.parse(read("manifest.webmanifest"));
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.scope, "./");
  assert.equal(manifest.start_url, "./?app=1");
  const icons = [...manifest.icons, { src: "app-icons/icon-180.png", sizes: "180x180" }];
  assert(icons.some((icon) => icon.purpose === "maskable"));
  for (const icon of icons) {
    const bytes = fs.readFileSync(path.join(root, icon.src.split("?")[0]));
    const [w, h] = icon.sizes.split("x").map(Number);
    assert.equal(bytes.readUInt32BE(16), w);
    assert.equal(bytes.readUInt32BE(20), h);
    assert.equal(bytes[25], 2, "PNG RGB opaco, sem cantos transparentes");
  }
  for (const src of [
    "manifest.webmanifest",
    "app-shell.mjs",
    "app-shell.css",
    "app-icons/icon-180.png",
  ])
    assert(read("index.html").includes(src));
});
test("catálogo com 15 jogos e motor original inalterado", () => {
  const html = read("index.html");
  const cards = [
    ...html.matchAll(
      /<button\s[^>]*data-(?:game|collection|sintonia|repasse|orbita|broto|cerco|logic|versus)="([^"]+)"/g,
    ),
  ];
  assert.equal(cards.length, 15);
  assert.equal(new Set(cards.map((m) => m[1])).size, 15);
  assert(read("app-shell.mjs").includes("document.querySelector('[data-mesa]')?.click()"));
  assert(!/localStorage\.(?:clear|removeItem|setItem)/.test(read("app-shell.mjs")));
});
test("service worker: todos os arquivos presentes, instalação, fallback offline e isolamento de caches", async () => {
  const entries = new Map(),
    listeners = new Map();
  const scope = "https://example.test/intuicao-app/";
  const stores = new Map([["foreign-cache", new Map()]]);
  const cacheAPI = {
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map());
      const store = stores.get(name);
      return {
        async addAll(urls) {
          for (let url of urls) {
            const relative = new URL(url).pathname.slice(new URL(scope).pathname.length);
            assert(fs.existsSync(path.join(root, relative)), relative);
            store.set(url, "offline:" + relative);
          }
        },
        async match(req, { ignoreSearch } = {}) {
          let addr = typeof req === "string" ? req : req.url;
          return store.get(ignoreSearch ? addr.split("?")[0] : addr);
        },
      };
    },
    async keys() {
      return [...stores.keys()];
    },
    async delete(name) {
      return stores.delete(name);
    },
    async match(req, { cacheName }) {
      return stores.get(cacheName)?.get(req);
    },
  };
  const context = {
    URL,
    caches: cacheAPI,
    Response: { error: () => "error" },
    fetch: async () => {
      throw Error("offline");
    },
    self: {
      registration: { scope },
      clients: { claim: async () => {} },
      skipWaiting: async () => {},
      addEventListener: (key, fn) => listeners.set(key, fn),
    },
  };
  context.importScripts = () => vm.runInContext(read("app-cache-list.js"), context);
  vm.createContext(context);
  vm.runInContext(read("sw.js"), context);
  const files = context.self.APP_FILES;
  assert(files.length >= 500);
  assert(files.every(noDevelopment));
  const dispatch = async (kind, req) => {
    let pending;
    listeners.get(kind)({
      request: req,
      waitUntil: (p) => (pending = p),
      respondWith: (p) => (pending = p),
    });
    return await pending;
  };
  await dispatch("install");
  const own = [...stores.keys()].find((k) => k.startsWith("intuicao-app-"));
  stores.set(own.replace(/-[^-]+$/, "-old"), new Map());
  await dispatch("activate");
  assert(stores.has("foreign-cache"));
  assert.equal(stores.size, 2);
  assert.equal(
    await dispatch("fetch", { method: "GET", url: scope + "?app=1", mode: "navigate" }),
    "offline:index.html",
  );
  assert.equal(
    await dispatch("fetch", { method: "GET", url: scope + "app.mjs?v=1", mode: "cors" }),
    "offline:app.mjs",
  );
  assert.equal(await dispatch("fetch", { method: "POST", url: scope + "private" }), undefined);
  assert.equal(
    await dispatch("fetch", { method: "GET", url: "https://other.test/file", mode: "cors" }),
    undefined,
  );
  assert.equal(
    await dispatch("fetch", {
      method: "GET",
      url: "https://example.test/other/file",
      mode: "cors",
    }),
    undefined,
  );
});

test("todos os quinze jogos têm três regras rápidas sem trocar os motores", async () => {
  const { QUICK_RULES } = await import("../dist/approved-game-shell.mjs");
  assert.deepEqual(
    Object.keys(QUICK_RULES).sort(),
    [
      "light",
      "cut",
      "pacto",
      "sintonia",
      "repasse",
      "foz",
      "refugio",
      "renovo",
      "desvio",
      "broto",
      "cerco",
      "mosaico",
      "quinhao",
      "estalo",
      "acorde",
    ].sort(),
  );
  for (const lines of Object.values(QUICK_RULES)) assert.equal(lines.length, 3);
  assert(!read("design-v2.css").includes("preview-art"));
  assert(!read("app-shell.mjs").includes("proposta.html"));
});

test("os quinze emblemas V4 históricos e os V7 aprovados são preservados e entram no cache offline", () => {
  const { createHash } = require("node:crypto");
  const expected = {
    "acorde.svg": "d21f183bb1308a0813ee6656a1ea3c0311c745f094ea8fc64143598dfd1e2c56",
    "broto.svg": "60bdf0efb9810e934a14a55d519f261a867963ab9218d44f3a29673e2284382c",
    "cerco.svg": "cf0697c9d937d4a3ccf62784942aa95981b1f23b11a1a1f4f8e55b6307ae9973",
    "cut.svg": "ba8f715e485ab00b42bb7ef36ca80ec7798ac1bc3289b8e918afe7bb295c3dd3",
    "desvio.svg": "127f307cf165fbae5679518a727c3fad0a43cb166e77a24e21dadfb8522e72f2",
    "estalo.svg": "191f5b729b74feebd70e6ba289e9bf158a260dca41715f7080ccc1f2bf602d73",
    "foz.svg": "5416335856761e453546090bfc4c9703ee0e38f95407eba0ed9c4ba3c147e731",
    "light.svg": "548b1f321cd9f8908e7559d12ab6683c52e52a092adb0009b4d4ec86c22ebdcd",
    "mosaico.svg": "876a16fdf27dc9f9d3aed8f45087583d816710d93d402d38ca23dd30acae4be4",
    "pacto.svg": "64f4b45d9bc06f9b9ca6a8a1a4c88305a337144c72ec2e8a99f772b65d243a08",
    "quinhao.svg": "c2d32368d298f0a87c784142eb4dbfb40bfcbb93f0003485a1595423e7c1764f",
    "refugio.svg": "6c1eb67655a07a21eaccf93b1fc01619b47b96e6bd3b8d51b9d438fd27982042",
    "renovo.svg": "e39a41fabb41010e9d6d0a389972b3c0a2aa10cfdd85e13cce105304e309736f",
    "repasse.svg": "0d70c33714099bb7e1c8d898b9044f2f96e0e3004833cbbb249956c95861a0c8",
    "sintonia.svg": "893681e1e73a1b257c849421e6dc6bfd1f21be82c30114a74be3c0ff410acc1f",
  };
  const artRoot = "platform-assets/game-emblems-v7/";
  const historicalRoot = "platform-assets/game-emblems-v4/";
  const expectedV7 = {
    "acorde.svg": "f3d7af9f6ba642fcd35e22b0780d179d9c5db504d29340a2daf48b53d8f6c869",
    "broto.svg": "d2dd267581c04cbd734e357bbd08ae04c46c1764bc3da1dbe8b600f7546590e7",
    "cerco.svg": "17676290220bbd9847767d3ff8f1cd97435e24a84abb1e38b8a50802cfb69f48",
    "cut.svg": "b42c459fbb297438b6c85fee5107b93c465fa396b8c8f56cfa1285f0e9ba6f01",
    "desvio.svg": "09ec6471120728c003f416d77c39df2aa0d548d9a751e2676a25680d15ca5ab2",
    "estalo.svg": "191f5b729b74feebd70e6ba289e9bf158a260dca41715f7080ccc1f2bf602d73",
    "foz.svg": "f3cd2b653b04b217e61578a8b6d33f6096996365ae8dea9d70d6148653610440",
    "light.svg": "8e739b93b4f8cdc72ded1bef51482602d992f52fad853e8b55f8489aad7308f8",
    "mosaico.svg": "769136fcd8fb8e1a6a264195f107796cfd72a3b4a2eaea5fb4b71dfed3f39c6a",
    "pacto.svg": "64f4b45d9bc06f9b9ca6a8a1a4c88305a337144c72ec2e8a99f772b65d243a08",
    "quinhao.svg": "c2d32368d298f0a87c784142eb4dbfb40bfcbb93f0003485a1595423e7c1764f",
    "refugio.svg": "c5a64c6317c07a294931b6dda61451157ec1998cf5198f753a9b3e4a893c4de9",
    "renovo.svg": "ffeb18717b30756fb7c12e87ba2115142e6847cf979b4e16537c9792e12b271d",
    "repasse.svg": "5f60a04d3e71d056f1f8afc2e000ee44586b7bc6114e4651c21c26663d422f73",
    "sintonia.svg": "3471e72c40d091ca904dd0631beb17521e33672dc62185bd5d46266c8c75b8c0",
  };
  const files = fs
    .readdirSync(path.join(root, artRoot))
    .filter((file) => file.endsWith(".svg"))
    .sort();
  assert.deepEqual(files, Object.keys(expected).sort());
  const css = read("design-v2.css");
  for (const file of files) {
    const oldHash = createHash("sha256")
      .update(fs.readFileSync(path.join(root, historicalRoot, file)))
      .digest("hex");
    const newHash = createHash("sha256")
      .update(fs.readFileSync(path.join(root, artRoot, file)))
      .digest("hex");
    assert.equal(oldHash, expected[file], file);
    assert.equal(newHash, expectedV7[file], file);
    if (["pacto.svg", "quinhao.svg", "estalo.svg"].includes(file))
      assert.equal(newHash, oldHash, file);
    else assert.notEqual(newHash, oldHash, file);
    assert(css.includes(artRoot + file), file);
    assert(read("app-cache-list.js").includes(artRoot + file), file);
  }
});

test("cinco destinos, atualização de rotas antigas e instalação nos Ajustes", () => {
  const js = read("app-shell.mjs");
  assert.deepEqual(
    [...js.matchAll(/^ \['([^']+)','([^']+)'/gm)].map((m) => m[1]),
    ["jogos", "mesa", "progress", "profile", "config"],
  );
  assert(!js.includes("app-install-page"));
  assert(js.includes("['app','offline'].includes(url.searchParams.get('screen'))"));
  assert(js.includes("history.replaceState(history.state,'',url)"));
  assert(js.includes("preferences?.append(offlinePanel)"));
  const css = read("app-shell.css");
  assert(!css.includes("repeat(4,minmax(0,1fr))"));
  assert(css.includes("repeat(5,minmax(0,1fr))"));
  assert(js.includes("createProgressPage(main)"));
});

test("a superfície superior instalada compartilha cor opaca com o tema nativo", () => {
  const manifest = JSON.parse(read("manifest.webmanifest"));
  assert.equal(manifest.theme_color, "#fffdf5");
  assert(read("index.html").includes('name="theme-color" content="#fffdf5"'));
  assert(
    read("index.html").includes('name="apple-mobile-web-app-status-bar-style" content="default"'),
  );
  const css = read("app-shell.css");
  assert(css.includes("padding-top:env(safe-area-inset-top,0px)"));
  assert(css.includes("background:#fffdf5"));
  assert(css.includes("backdrop-filter:none"));
  assert(css.includes("transform:none"));
});
