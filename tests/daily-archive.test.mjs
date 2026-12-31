import test from "node:test";
import assert from "node:assert/strict";
import { ACTIVE_GAME_IDS } from "../dist/game-catalog.mjs";
import { dailyIndex } from "../dist/collection-state.mjs";
import { dailyChallengeForDay } from "../dist/daily-challenge.mjs";
import { createProgressBackup, parseProgressBackup } from "../dist/progress-backup.mjs";
import {
  DAILY_ARCHIVE_STORAGE,
  DAILY_CAMPAIGNS,
  DAILY_DUELS,
  civilDay,
  validDay,
  availableDailyDay,
  requestedDailyDay,
  campaignDailyIndex,
  resolveCampaignDaily,
  dailyCampaignSession,
  saveDailyCampaign,
  readDailyProgress,
  duelDailyMap,
  monthDays,
  dailyRecord,
  recordDailyCompletion,
  saveDailyDuel,
  dailyDuelSession,
} from "../dist/daily-archive.mjs";
import { lightLevels } from "../dist/light-levels.mjs";
import { DESVIO_MAPS } from "../dist/desvio.mjs";
import { BROTO_MAPS, createBroto } from "../dist/broto/engine.mjs";
import { CERCO_MAPS, createCerco } from "../dist/cerco/engine.mjs";
import { loadVersusGame } from "../dist/versus/metadata.mjs";
const store = (initial = {}) => {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, v),
    removeItem: (k) => map.delete(k),
    map,
  };
};
test("as oito campanhas e os sete duelos cobrem os 15 jogos públicos", () => {
  assert.deepEqual([...DAILY_CAMPAIGNS, ...DAILY_DUELS], ACTIVE_GAME_IDS);
  assert.equal(DAILY_CAMPAIGNS.length, 8);
  assert.equal(DAILY_DUELS.length, 7);
});
test("datas reais, fuso original, limites e mês bissexto", () => {
  const before = new Date("2026-12-29T02:59:59Z"),
    after = new Date("2026-12-29T03:00:00Z");
  assert.equal(civilDay("light", before), "2026-12-28");
  assert.equal(civilDay("light", after), "2026-12-29");
  assert.equal(civilDay("pacto", after), after.toLocaleDateString("sv-SE"));
  assert.equal(validDay("2028-02-29"), true);
  assert.equal(validDay("2026-02-29"), false);
  assert.equal(validDay("2026-11-31"), false);
  assert.equal(validDay("2026-1-01"), false);
  assert.equal(availableDailyDay("light", "2026-11-10", after), false);
  assert.equal(availableDailyDay("light", "2026-11-11", after), true);
  assert.equal(availableDailyDay("light", "2026-12-30", after), false);
  assert.equal(availableDailyDay("desvio", "2026-12-28", after), false);
  assert.equal(availableDailyDay("desvio", "2026-12-29", after), true);
  assert.equal(
    requestedDailyDay("light", { dataset: { archiveDay: "2026-11-20" } }, after),
    "2026-11-20",
  );
  assert.equal(requestedDailyDay("light", { dataset: { archiveDay: "2026-12-30" } }, after), null);
  assert.equal(monthDays(2028, 1).days.length, 29);
  assert.equal(monthDays(2026, 11).offset, 2);
});
test("mesma fase diária de cada campanha para todas as datas antigas", () => {
  for (const game of DAILY_CAMPAIGNS)
    for (let i = 11; i <= 30; i++) {
      const day = "2026-11-" + i;
      assert.equal(campaignDailyIndex(game, day, 80), dailyIndex(game, day, 80));
      if (game === "light" || game === "cut")
        assert.equal(campaignDailyIndex(game, day, 80), dailyChallengeForDay(game, day, 80).index);
    }
});
test("mapas determinísticos homologados e engines puros dos sete duelos", async () => {
  for (const game of DAILY_DUELS) {
    const loaded = ["desvio", "broto", "cerco"].includes(game) ? null : await loadVersusGame(game);
    const maps =
      game === "desvio"
        ? DESVIO_MAPS
        : game === "broto"
          ? BROTO_MAPS
          : game === "cerco"
            ? CERCO_MAPS
            : loaded.maps;
    const seen = new Set();
    for (let i = 0; i < 120; i++) {
      const day = new Date(Date.UTC(2026, 11, 29 + i, 12)).toISOString().slice(0, 10);
      const map = duelDailyMap(game, day, maps);
      assert.equal(duelDailyMap(game, day, maps).id, map.id);
      assert.equal(duelDailyMap(game, day, [...maps].reverse()).id, map.id);
      assert.ok(maps.includes(map));
      seen.add(map.id);
      if (game === "broto") assert.equal(createBroto(0, map.id).mapId, map.id);
      if (game === "cerco") assert.equal(createCerco(0, map.id).mapId, map.id);
      if (loaded) {
        const state = loaded.engine.createState({ mapId: map.id, mode: "local" });
        assert.equal(state.mapId ?? "classic", map.id);
        assert.ok(loaded.engine.getLegalMoves(state).length);
      }
    }
    assert.ok(seen.size > 1, game);
  }
});
test("não presume datas de saves, persistência diária isolada, replay e backup", () => {
  const ordinary = '{"version":1,"games":{"mosaico":{"ordinary":"preservado"}}}';
  const s = store({
    "intuicao.versus.v1": ordinary,
    "intuicao.campaign.light.progress.v1": '{"version":1,"completedIds":["luz"]}',
  });
  assert.equal(dailyRecord("light", "2026-11-20", s), null);
  assert.equal(recordDailyCompletion("light", "2026-11-20", "luz", s), true);
  const first = dailyRecord("light", "2026-11-20", s);
  assert.equal(recordDailyCompletion("light", "2026-11-20", "luz", s), true);
  assert.equal(dailyRecord("light", "2026-11-20", s).completedAt, first.completedAt);
  assert.ok(recordDailyCompletion("repasse", "2026-11-22", 1, s));
  assert.equal(dailyRecord("repasse", "2026-11-22", s).challengeId, "1");
  const day = "2026-12-29",
    record = { version: 1, actions: [{ cell: 0 }], cursor: 1 };
  assert.ok(saveDailyDuel("mosaico", day, "classic", record, false, s));
  assert.deepEqual(dailyDuelSession("mosaico", day, "classic", s), record);
  assert.equal(dailyRecord("mosaico", day, s).completedAt, null);
  assert.equal(dailyDuelSession("mosaico", day, "outro", s), null);
  assert.equal(s.getItem("intuicao.versus.v1"), ordinary);
  assert.ok(saveDailyDuel("mosaico", day, "classic", record, true, s));
  assert.ok(dailyRecord("mosaico", day, s).completedAt);
  assert.equal(dailyDuelSession("mosaico", day, "classic", s), null);
  assert.ok(saveDailyDuel("mosaico", day, "classic", record, false, s));
  assert.ok(dailyRecord("mosaico", day, s).completedAt);
  assert.equal(
    parseProgressBackup(JSON.stringify(createProgressBackup(s))).records.find(
      (x) => x.key === DAILY_ARCHIVE_STORAGE,
    ).raw,
    s.getItem(DAILY_ARCHIVE_STORAGE),
  );
});

test("Reflexos: colisão real de dias não duplica conclusão; IDs estáveis ao reordenar catálogo", () => {
  const a = "2026-11-29",
    b = "2026-12-06",
    game = "light";
  const s = store({
    "intuicao.campaign.light.progress.v1": JSON.stringify({
      completedIds: [String(lightLevels[28].id)],
    }),
  });
  const ca = resolveCampaignDaily(game, a, lightLevels, { pin: true, store: s });
  const cb = resolveCampaignDaily(game, b, lightLevels, { pin: true, store: s });
  assert.equal(ca.index, cb.index);
  assert.equal(ca.challengeId, cb.challengeId);
  assert.equal(ca.index, campaignDailyIndex(game, a, lightLevels.length));
  assert.equal(ca.index, 28);
  assert.ok(!dailyRecord(game, a, s).completedAt);
  assert.ok(!dailyRecord(game, b, s).completedAt);
  assert.ok(recordDailyCompletion(game, a, ca.challengeId, s));
  assert.ok(dailyRecord(game, a, s).completedAt);
  assert.ok(!dailyRecord(game, b, s).completedAt);
  assert.equal(
    resolveCampaignDaily(game, b, [{ id: "new" }, ...lightLevels].reverse(), { store: s })
      .challengeId,
    cb.challengeId,
  );
  assert.equal(recordDailyCompletion(game, b, "outro", s), false);
  assert.ok(!dailyRecord(game, b, s).completedAt);
});

test("tentativas de campanha, datas e contagem independente: vitória preserva tentativa comum", () => {
  const s = store({ "intuicao.campaign.original.v1": '{"light:legacy":{"state":{"angle":90}}}' });
  const a = "2026-11-29",
    b = "2026-12-06",
    game = "light";
  const ca = resolveCampaignDaily(game, a, lightLevels, { pin: true, store: s });
  const cb = resolveCampaignDaily(game, b, lightLevels, { pin: true, store: s });
  const snapshot = { state: { angle: 12 } };
  assert.ok(saveDailyCampaign(game, a, ca.challengeId, snapshot, false, s));
  assert.deepEqual(dailyCampaignSession(game, a, ca.challengeId, s), snapshot);
  assert.equal(dailyCampaignSession(game, b, cb.challengeId, s), null);
  assert.equal(readDailyProgress(s).total, 0);
  assert.ok(recordDailyCompletion(game, a, ca.challengeId, s));
  assert.equal(dailyCampaignSession(game, a, ca.challengeId, s), null);
  assert.ok(!dailyRecord(game, b, s).completedAt);
  assert.equal(readDailyProgress(s).total, 1);
  assert.equal(
    s.getItem("intuicao.campaign.original.v1"),
    '{"light:legacy":{"state":{"angle":90}}}',
  );
  assert.ok(recordDailyCompletion(game, a, ca.challengeId, s));
  assert.equal(readDailyProgress(s).total, 1);
});
