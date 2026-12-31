import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalizeLibraryPreferences } from "../dist/library-preferences.mjs";

const read = (file) => readFileSync(new URL(`../dist/${file}`, import.meta.url), "utf8");
const html = read("index.html");
const catalog = html.match(/<nav class="games"[\s\S]*?<\/nav>/)?.[0];
const gameAttributes =
  /data-(?:game|collection|sintonia|repasse|orbita|broto|cerco|logic|versus)="([^"]+)"/g;
const gameIds = [...catalog.matchAll(gameAttributes)].map((match) => match[1]);

test("catálogo mantém exatamente os 15 jogos ativos, sem campanhas arquivadas", () => {
  assert.equal(gameIds.length, 15);
  assert.equal(new Set(gameIds).size, 15);
  for (const id of ["divisa", "orbita", "elo", "prumo", "pulso", "mirante"])
    assert(!gameIds.includes(id));
  for (const id of ["refugio", "renovo", "foz", "cerco", "broto"]) assert(gameIds.includes(id));
});

test("home usa um único Todos e agrupa favoritos e recentes em Minha mesa", () => {
  const home = html.slice(0, html.indexOf('<section id="selection"'));
  assert.doesNotMatch(home, /Continuar jogando|data-continue-game|id="continue-playing"/i);
  assert.doesNotMatch(catalog, /<img\b|<canvas\b|<svg\b|game-thumbnail|board-thumbnail/);
  // "Todos" é uma categoria, não um segundo filtro concorrente.
  assert.equal([...home.matchAll(/data-category=""/g)].length, 1);
  assert.doesNotMatch(home, /data-library-filter="all"/);
  assert.match(home, /data-mesa[^>]*>Minha mesa<\/button>/);
  const desk = home.match(/id="mesa-opcoes"[^>]*hidden[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? "";
  for (const kind of ["favorites", "recent"])
    assert.match(desk, new RegExp(`data-library-filter="${kind}"`));
});

test("configurações não oferecem alternância visual nem alteram o estado dos jogos", () => {
  const preferences = read("preferences-dialog.mjs");
  assert.doesNotMatch(
    preferences,
    /data-skin-options|data-refugio-skin|cloneNode|solutionState|applyAction|writeProgress|intuicao\.logica\.v1/,
  );
  for (const setting of [
    "preferences-motion-title",
    "preferences-sound-title",
    "preferences-size-title",
    "preferences-backup-title",
  ])
    assert(preferences.includes(setting), setting);
});

test("visual Atualizado ignora preferência histórica sem escrever no armazenamento", async () => {
  const { createGameAppearance } = await import("../dist/game-appearance.mjs");
  for (const game of ["pacto", "sintonia", "repasse"]) {
    const attributes = new Map();
    const scope = {
      localStorage: {
        getItem() {
          throw Error("valor clássico inerte");
        },
        setItem() {
          throw Error("não gravar");
        },
      },
    };
    const host = {
      setAttribute: (key, value) => attributes.set(key, value),
      removeAttribute: (key) => attributes.delete(key),
    };
    const appearance = createGameAppearance(host, game, scope);
    appearance.mount({
      insertAdjacentHTML() {
        throw Error("não montar seletor");
      },
    });
    assert.equal(attributes.get("data-game-appearance"), "updated");
    appearance.leave();
    assert(!attributes.has("data-game-appearance"));
  }
});

test("preferências removem referências retiradas sem alterar o objeto recebido", () => {
  const input = { favorites: ["divisa", "pulso"], recent: ["orbita", "refugio", "pulso"] };
  const before = structuredClone(input);
  assert.deepEqual(normalizeLibraryPreferences(input, gameIds), {
    favorites: [],
    recent: ["refugio"],
  });
  assert.deepEqual(input, before);
});

test("configurações têm título acessível, fechamento e retorno de foco", () => {
  const preferences = read("preferences-dialog.mjs");
  assert.match(preferences, /aria-labelledby', 'preferences-title'/);
  assert.match(preferences, /doc.createElement\('section'\)/);
  assert.match(preferences, /intuicao:navigate-main/);
  assert.match(preferences, /aria-label="Fechar configurações"/);
  assert.match(preferences, /dialog\.showModal\(\)/);
  assert.match(preferences, /dialog\.addEventListener\('close',[\s\S]*trigger\.focus/);
  assert.match(preferences, /#progress-backup-panel|getElementById\('progress-backup-panel'\)/);
});

test("cada jogo ativo preserva o recorte histórico e o resumo das regras", async () => {
  const { GAME_INFO } = await import("../dist/game-info-content.mjs");
  for (const id of gameIds) {
    const image = readFileSync(new URL(`../dist/assets/tabuleiros/${id}.png`, import.meta.url));
    assert.equal(image.readUInt32BE(16), 248, id);
    assert.equal(image.readUInt32BE(20), 166, id);
    assert(image.length < 20_000, id);
    assert(GAME_INFO[id].summary.trim().length > 0, id);
  }
});
