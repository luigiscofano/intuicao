import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  normalizeProfile,
  readProfile,
  exportProfile,
  parseProfile,
  PROFILE_KEY,
  dailyPublicLink,
  profilePageUrl,
  isProfilePage,
} from "../dist/v5-personal.mjs";
import { v5ResultArtMarkup } from "../dist/v5-feedback.mjs";
import { phaseNumber } from "../dist/v5-selection.mjs";
const read = (file) => readFileSync(new URL("../dist/" + file, import.meta.url), "utf8");
test("perfil local valida apenas seus próprios campos e o backup não inclui progresso", () => {
  const expected = { name: "Ana", mascot: "capivara", color: "lago", title: "Inventor" };
  assert.deepEqual(
    normalizeProfile({ ...expected, name: " Ana ", completed: ["fase1"], admin: true }),
    expected,
  );
  assert.deepEqual(parseProfile(exportProfile(expected)), expected);
  assert.deepEqual(
    readProfile({
      getItem(key) {
        assert.equal(key, PROFILE_KEY);
        return exportProfile(expected).includes("Ana") ? JSON.stringify(expected) : null;
      },
    }),
    expected,
  );
  assert.equal(normalizeProfile({ name: "x".repeat(50) }).name.length, 32);
  assert.deepEqual(
    normalizeProfile({ mascot: "não existe", title: "não existe", color: "red" }),
    normalizeProfile(null),
  );
  assert.throws(() => parseProfile('{"format":"intuicao-profile","version":2,"profile":{}}'));
  assert.throws(() => parseProfile('{"format":"backup","version":1,"profile":{}}'));
  assert.throws(() => parseProfile('{"format":"intuicao-profile","version":1,"profile":[]}'));
  assert(!exportProfile(expected).includes("completed"));
});
test("desafio compartilhável aponta à fase pública real sem incluir perfil", () => {
  const url = new URL(dailyPublicLink(new Date("2026-12-29T15:00:00Z")));
  assert.equal(url.origin, "https://luigiscofano.github.io");
  assert.equal(url.pathname, "/intuicao/");
  assert.equal(url.searchParams.get("game"), "light");
  assert(url.searchParams.get("fase"));
  assert(!url.href.includes(PROFILE_KEY));
});
test("arte de vitória decorativa cobre apenas jogos ativos e mantém alternativa estática", () => {
  for (const game of [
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
  ]) {
    const markup = v5ResultArtMarkup(game, { animate: false });
    assert(markup.includes("v5-celebration-static"));
    assert(markup.includes('aria-hidden="true"'));
    assert(markup.includes("/" + game + ".svg"));
    assert(read("platform-assets/game-emblems-v4/" + game + ".svg").startsWith("<svg"));
  }
  assert.equal(v5ResultArtMarkup("pulso"), "");
});
test("fase é identificada pelo rótulo nativo, sem inferir dificuldade ou progresso", () => {
  const fake = (label) => ({ getAttribute: () => label, querySelector: () => null });
  assert.equal(phaseNumber(fake("Nível 35, concluído")), 35);
  assert.equal(phaseNumber(fake("Fase 80, Modo Sábio")), 80);
  assert.equal(phaseNumber(fake("Sem fase")), 0);
});
test("as máscaras autorizadas são recursos offline sem substituir sprites originais", () => {
  for (const file of ["front.svg", "side.svg"]) {
    const name = "platform-assets/fauna-masks-v5/" + file;
    assert(read(name).startsWith("<svg"));
    assert(read("app-cache-list.js").includes(name));
  }
  assert(read("v5-personal.css").includes("fauna-masks-v5/front.svg"));
  assert(read("v5-personal.css").includes("fauna-masks-v5/side.svg"));
});

test("a atualização explícita revalida o inventário HTTP e preserva o armazenamento local", () => {
  assert(read("app-shell.mjs").includes("updateViaCache:'none'"));
  assert(read("sw.js").includes("INTUICAO_UPDATE_READY"));
  assert(read("v5-update.mjs").includes("INTUICAO_UPDATE_READY"));
  assert(read("v5-update.mjs").includes("!playing()"));
  assert(!/localStorage\.(clear|removeItem|setItem)/.test(read("v5-update.mjs")));
});

test("Perfil independente preserva modo app, edição e privacidade da URL", () => {
  const url = profilePageUrl(
    "https://example.test/intuicao/?app=1&mesa=recent&game=light&fase=1&dia=2026-12-29",
  );
  assert.equal(url.searchParams.get("app"), "1");
  assert.equal(url.searchParams.get("screen"), "profile");
  for (const key of ["game", "fase", "dia", "category", "mesa", "edit"])
    assert.equal(url.searchParams.has(key), false);
  assert(isProfilePage(url.href));
  assert(!isProfilePage("https://example.test/?game=light&screen=profile"));
  assert.equal(profilePageUrl(url.href, true).searchParams.get("edit"), "1");
  assert.equal(profilePageUrl(profilePageUrl(url.href, true).href).searchParams.has("edit"), false);
  assert.match(read("v5-personal.mjs"), /createElement\('section'\);atelier\.id='v5-atelier'/);
  assert.match(read("v5-personal.mjs"), /profileHome\.id='v8-profile-home'/);
  assert.doesNotMatch(read("v5-personal.mjs"), /atelier\.showModal\(|data-p-profile-short/);
  assert.match(read("app-shell.mjs"), /\['profile','Perfil',icon/);
  assert.doesNotMatch(read("app-shell.mjs"), /tab==='profile'&&button.dataset.appTab==='mesa'/);
  assert.match(read("main-page-swipe.mjs"), /tabOrder.includes\(currentTab\(\)\)/);
});
