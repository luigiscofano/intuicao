import test from "node:test";
import assert from "node:assert/strict";
import {
  ACHIEVEMENT_GAMES,
  readAchievements,
  readCampaignProgress,
} from "../dist/achievements.mjs";
import { CONTENT_REVISION } from "../dist/sintonia/campaign.mjs";

const catalog = (id) => ACHIEVEMENT_GAMES.find((game) => game.id === id);
function store(data = {}) {
  const records = new Map(
    Object.entries(data).map(([key, value]) => [
      key,
      typeof value === "string" ? value : JSON.stringify(value),
    ]),
  );
  return {
    records,
    getItem(key) {
      return records.get(key) ?? null;
    },
    setItem() {
      throw Error("Somente leitura");
    },
    removeItem() {
      throw Error("Somente leitura");
    },
  };
}
test("página vazia só contém as oito campanhas, seis faixas reais e 640 fases", () => {
  const result = readCampaignProgress(store());
  assert.equal(result.total, 640);
  assert.equal(result.completed, 0);
  assert.deepEqual(
    result.games.map((game) => game.id),
    ["light", "cut", "pacto", "sintonia", "repasse", "foz", "refugio", "renovo"],
  );
  for (const game of result.games) {
    assert.deepEqual(
      game.bands.map((band) => band.total),
      [15, 15, 15, 15, 15, 5],
    );
    assert.equal(game.available, 80);
  }
});
test("mesmas conclusões atuais que o leitor consolidado, sem confundir falta de registro com ausência de dicas", () => {
  const light = catalog("light").levels;
  const pacto = catalog("pacto").levels;
  const sintonia = catalog("sintonia").levels;
  const repasse = catalog("repasse").levels;
  const foz = catalog("foz").levels;
  const storage = store({
    "intuicao.campaign.light.progress.v1": {
      version: 1,
      completedIds: [light[0].id, light[16].id, light[16].id, "custom", null],
    },
    "intuicao.collection.v1": { version: 1, completed: [pacto[0].id] },
    "intuicao.answers.v1": {
      ["light:" + light[0].id]: { assisted: true },
      ["pacto:" + pacto[0].id]: { assisted: false },
      ["light:" + light[1].id]: { assisted: true },
    },
    "intuicao.sintonia.v1": {
      version: 1,
      contentRevision: CONTENT_REVISION,
      campaign: {
        completed: {
          [sintonia[0].id]: { assisted: true },
          [sintonia[76].id]: { assisted: false },
          [sintonia[4].id]: {},
        },
      },
    },
    "intuicao.repasse.v1": {
      version: 1,
      campaign: { completed: { [repasse[0].id]: { assisted: false } } },
      endless: { solved: 300 },
    },
    "intuicao.logica.v1": {
      version: 1,
      games: {
        foz: {
          completed: {
            [foz[0].id]: { version: foz[0].version, assisted: false },
            [foz[1].id]: { version: foz[1].version + 1, assisted: true },
            [foz[2].id]: { version: foz[2].version },
          },
        },
      },
    },
    "intuicao.versus.v1": { version: 1, games: { mosaico: { winner: 0, score: 30 } } },
  });
  const before = [...storage.records];
  const result = readCampaignProgress(storage);
  assert.equal(result.completed, 9);
  assert.equal(result.completed, readAchievements(storage).total);
  assert.equal(result.assisted, 2);
  assert.equal(result.independent, 3);
  assert.equal(result.recorded, 4);
  assert.equal(result.independent + result.assisted + result.recorded, result.completed);
  assert.equal(result.games.find((game) => game.id === "sintonia").bands[5].completed, 1);
  assert.equal(result.games.find((game) => game.id === "light").bands[1].completed, 1);
  assert.deepEqual([...storage.records], before);
});
test("dados ilegíveis ou inacessíveis não criam marcas nem são alterados", () => {
  assert.equal(
    readCampaignProgress(store({ "intuicao.campaign.cut.progress.v1": "{" })).completed,
    0,
  );
  assert(
    readCampaignProgress({
      getItem() {
        throw Error("Sem acesso");
      },
    }).warnings.length,
  );
});
