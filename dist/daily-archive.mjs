import { writeProgress } from "./progress-write-guard.mjs";
import { ACTIVE_GAME_IDS } from "./game-catalog.mjs";
import { dailyIndex } from "./collection-state.mjs";
import { DAILY_CATALOGUE_V1 } from "./daily-catalogue-v1.mjs";

// As campanhas mantêm o sorteio editorial existente. O histórico novo registra
// uma data só quando a partida diária daquela data termina de verdade.
export const CAMPAIGN_DAILY_START = "2026-11-11";
export const DUEL_DAILY_START = "2026-12-29";
export const DAILY_ARCHIVE_STORAGE = "intuicao.daily-archive.v1";
export const DAILY_CAMPAIGNS = Object.freeze(ACTIVE_GAME_IDS.slice(0, 8));
export const DAILY_DUELS = Object.freeze(ACTIVE_GAME_IDS.slice(8));
const localDays = new Set(["pacto", "sintonia", "repasse"]);
const formatDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Sao_Paulo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const monthLabel = new Intl.DateTimeFormat("pt-BR", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export function civilDay(game, date = new Date()) {
  // Estes três motores já usavam a data local do visitante; preserva a identidade.
  if (localDays.has(game)) return date.toLocaleDateString("sv-SE");
  const parts = formatDay.formatToParts(date);
  return ["year", "month", "day"].map((k) => parts.find((p) => p.type === k).value).join("-");
}
export function validDay(day) {
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(day + "T12:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day;
}
export function firstDailyDay(game) {
  return DAILY_CAMPAIGNS.includes(game)
    ? CAMPAIGN_DAILY_START
    : DAILY_DUELS.includes(game)
      ? DUEL_DAILY_START
      : null;
}
export function availableDailyDay(game, day, now = new Date()) {
  const first = firstDailyDay(game);
  return Boolean(first && validDay(day) && day >= first && day <= civilDay(game, now));
}
export function requestedDailyDay(game, source, now = new Date()) {
  const day =
    source?.currentTarget?.dataset?.archiveDay ??
    source?.dataset?.archiveDay ??
    civilDay(game, now);
  return availableDailyDay(game, day, now) ? day : null;
}
export function dateLabel(day) {
  return validDay(day) ? day.split("-").reverse().join("/") : "";
}
export function campaignDailyIndex(game, day, count) {
  if (
    !DAILY_CAMPAIGNS.includes(game) ||
    !validDay(day) ||
    !Number.isSafeInteger(count) ||
    count < 1
  )
    throw new RangeError("Data ou catálogo diário inválido.");
  return dailyIndex(game, day, count);
}
function stableId(game, day, store) {
  const roster = DAILY_CATALOGUE_V1[game];
  return dailyRecord(game, day, store)?.challengeId ?? roster[dailyIndex(game, day, roster.length)];
}
export function resolveCampaignDaily(
  game,
  day,
  levels,
  { pin = false, store = browserStorage() } = {},
) {
  if (!DAILY_CAMPAIGNS.includes(game) || !validDay(day) || !Array.isArray(levels)) return null;
  const challengeId = stableId(game, day, store);
  const index = levels.findIndex((item) => String(item.id) === challengeId);
  // Não trocar silenciosamente um desafio se o catálogo futuro perder seu ID.
  if (index < 0) return null;
  if (pin) writeRecord(game, day, (old) => ({ ...old, challengeId }), store);
  return { game, day, index, challengeId };
}
export function duelDailyMap(game, day, maps, store = browserStorage()) {
  if (!DAILY_DUELS.includes(game) || !validDay(day) || !Array.isArray(maps) || !maps.length)
    throw new RangeError("Mapa diário inválido.");
  // A ordem é a do catálogo homologado, sem criar novos mapas ou alterar regras.
  return maps.find((map) => String(map.id) === stableId(game, day, store)) ?? null;
}
export function monthDays(year, month) {
  const first = new Date(Date.UTC(year, month, 1, 12));
  return {
    title: monthLabel.format(first),
    offset: first.getUTCDay(),
    days: Array.from({ length: new Date(Date.UTC(year, month + 1, 0, 12)).getUTCDate() }, (_, i) =>
      new Date(Date.UTC(year, month, i + 1, 12)).toISOString().slice(0, 10),
    ),
  };
}
function browserStorage() {
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
}
function envelope(store) {
  const raw = store?.getItem(DAILY_ARCHIVE_STORAGE);
  if (!raw) return { version: 1, games: {} };
  const data = JSON.parse(raw);
  if (
    data.version !== 1 ||
    !data.games ||
    typeof data.games !== "object" ||
    Array.isArray(data.games)
  )
    throw new Error("Histórico diário incompatível.");
  return data;
}
export function dailyRecord(game, day, store = browserStorage()) {
  if (!firstDailyDay(game) || !validDay(day)) return null;
  try {
    return envelope(store).games[game]?.[day] ?? null;
  } catch {
    return null;
  }
}
function writeRecord(game, day, change, store = browserStorage()) {
  if (!availableDailyDay(game, day)) return false;
  try {
    if (!store) return false;
    const data = envelope(store),
      days = data.games[game] ?? {};
    const result = change(days[day] ?? {});
    days[day] = result;
    data.games[game] = days;
    writeProgress(store, DAILY_ARCHIVE_STORAGE, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
export function recordDailyCompletion(game, day, challengeId, store = browserStorage()) {
  if (
    (typeof challengeId !== "string" || !challengeId) &&
    (!Number.isSafeInteger(challengeId) || challengeId < 1)
  )
    return false;
  challengeId = String(challengeId);
  const prior = dailyRecord(game, day, store)?.challengeId;
  if (prior && prior !== challengeId) return false;
  return writeRecord(
    game,
    day,
    (old) => {
      const { session, ...rest } = old;
      return { ...rest, challengeId, completedAt: old.completedAt ?? new Date().toISOString() };
    },
    store,
  );
}
export function saveDailyDuel(game, day, mapId, session, completed, store = browserStorage()) {
  if (!DAILY_DUELS.includes(game) || typeof mapId !== "string" || !mapId) return false;
  const prior = dailyRecord(game, day, store)?.challengeId;
  if (prior && prior !== mapId) return false;
  return writeRecord(
    game,
    day,
    (old) => {
      // Vitória/empate concluem a experiência; não acumulamos históricos de replay.
      const record = {
        challengeId: mapId,
        completedAt: old.completedAt ?? (completed ? new Date().toISOString() : null),
      };
      if (!completed) record.session = session;
      return record;
    },
    store,
  );
}
// As tentativas datadas são independentes das tentativas da campanha. O motor
// que produziu o snapshot é também responsável pela validação ao restaurá-lo.
export function saveDailyCampaign(
  game,
  day,
  id,
  session,
  finished = false,
  store = browserStorage(),
) {
  if (!DAILY_CAMPAIGNS.includes(game)) return false;
  const challengeId = String(id),
    prior = dailyRecord(game, day, store)?.challengeId;
  if (prior && prior !== challengeId) return false;
  return writeRecord(
    game,
    day,
    (old) => {
      const { session: previous, ...rest } = old;
      return { ...rest, challengeId, ...(!finished ? { session } : {}) };
    },
    store,
  );
}
export function dailyCampaignSession(game, day, id, store = browserStorage()) {
  if (!DAILY_CAMPAIGNS.includes(game)) return null;
  const r = dailyRecord(game, day, store);
  return r?.challengeId === String(id) ? (r.session ?? null) : null;
}
export function dailyDuelSession(game, day, mapId, store = browserStorage()) {
  const r = dailyRecord(game, day, store);
  return r?.challengeId === mapId && r.session ? r.session : null;
}

// Conta conclusões por jogo/data, sem usar resultados da campanha ou duplicar replay.
export function readDailyProgress(store = browserStorage()) {
  try {
    const data = envelope(store).games;
    const byGame = Object.fromEntries(
      ACTIVE_GAME_IDS.map((game) => [
        game,
        Object.entries(data[game] ?? {}).filter(
          ([day, record]) => availableDailyDay(game, day) && Boolean(record?.completedAt),
        ).length,
      ]),
    );
    return {
      total: Object.values(byGame).reduce((a, b) => a + b, 0),
      games: Object.values(byGame).filter(Boolean).length,
      byGame,
    };
  } catch {
    return { total: 0, games: 0, byGame: {} };
  }
}
