import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getLightPhaseIndex,
  lightPhaseHref,
  lightPhaseShareUrl,
  setLightPhaseLocation,
} from "../dist/light-phase-route.mjs";

test("a rota da fase continua estável depois de reordenar o catálogo", () => {
  const a = { id: "light-v3-1" },
    b = { id: "light-v5-legacy-2" };
  assert.equal(getLightPhaseIndex([a, b], b.id), 1);
  assert.equal(getLightPhaseIndex([b, a], b.id), 0);
  assert.equal(getLightPhaseIndex([b, a], "ausente"), -1);
  assert.equal(getLightPhaseIndex([b, a], null), -1);
  assert.equal(lightPhaseHref(b.id), "?game=light&fase=light-v5-legacy-2");
  assert.equal(lightPhaseHref(), "?game=light");
});

test("a fase não vaza para outro jogo, e voltar ao seletor limpa só a fase", () => {
  const browser = { location: { href: "https://example.org/intuicao/?game=cerco" }, history: {} };
  browser.history.pushState = (_, __, url) => {
    browser.location.href = url.href;
  };
  browser.history.replaceState = browser.history.pushState;
  setLightPhaseLocation(browser, "fase-a");
  assert.equal(browser.location.href, "https://example.org/intuicao/?game=cerco");
  browser.location.href = "https://example.org/intuicao/?game=light&category=intuicao";
  setLightPhaseLocation(browser, "fase-a", true);
  assert.match(browser.location.href, /&fase=fase-a$/);
  setLightPhaseLocation(browser, null);
  assert.equal(browser.location.href, "https://example.org/intuicao/?game=light&category=intuicao");
});

test("o endereço diário fixa fase e data sem guardar detalhes da tentativa", () => {
  assert.equal(lightPhaseHref("fase-a", "2026-12-17"), "?game=light&fase=fase-a&dia=2026-12-17");
  const browser = {
    location: { href: "https://example.org/intuicao/?game=light&mesa=recent" },
    history: {},
  };
  browser.history.replaceState = (_, __, url) => {
    browser.location.href = url.href;
  };
  setLightPhaseLocation(browser, "fase-a", false, "2026-12-17");
  assert.match(browser.location.href, /&fase=fase-a&dia=2026-12-17$/);
  setLightPhaseLocation(browser, "fase-b");
  assert.equal(
    browser.location.href,
    "https://example.org/intuicao/?game=light&mesa=recent&fase=fase-b",
  );
});

test("o link compartilhado preserva a base publicada, mas não os dados da aba", () => {
  const location =
    "https://example.org/intuicao/index.html?game=light&mesa=recent&fase=antiga#painel";
  assert.equal(
    lightPhaseShareUrl(location, "fase-a", "2026-12-17"),
    "https://example.org/intuicao/?game=light&fase=fase-a&dia=2026-12-17",
  );
  assert.equal(
    lightPhaseShareUrl(location, "fase-b"),
    "https://example.org/intuicao/?game=light&fase=fase-b",
  );
  assert.equal(lightPhaseShareUrl(location, null), null);
});
