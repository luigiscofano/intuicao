// Normaliza a sessão e preserva tentativas históricas; a interface decide quando persistir.
import { CAMPAIGN, CONTENT_REVISION } from "./campaign.mjs";
import { RULES_VERSION } from "./engine.mjs";
import { validateActiveSintoniaLevel } from "./active-rules.mjs";
import {
  archivedSintoniaLevel,
  sintoniaDefinitionKey,
  persistableSintoniaLevel,
  levelContentRevision,
  previouslyLearnedSintoniaMechanics,
} from "./service.mjs";

const clone = (value) => structuredClone(value);
export const MECHANIC_TEXT = {
  walls: [
    "Paredes e recuos",
    "Uma parede mantém um animal parado naquela direção, enquanto os outros continuam.",
  ],
  plate: [
    "Placas de pressão",
    "Um animal sobre uma placa mantém a cancela correspondente aberta. A abertura deste comando é a que existia antes de todos se moverem.",
  ],
  switch: [
    "Interruptores",
    "Entrar e terminar sobre o interruptor alterna sua cancela. Sair não desfaz a mudança; ficar parado não aciona de novo.",
  ],
  key: [
    "Chaves",
    "Terminar sobre uma chave abre sua cancela permanentemente nesta tentativa. Desfazer também restaura a chave.",
  ],
  ice: [
    "Gelo",
    "Ao entrar no gelo, o animal desliza na direção escolhida até a primeira casa comum ou um bloqueio. Tudo conta como um comando.",
  ],
  alternate: [
    "Cancelas alternativas",
    "O mesmo interruptor alterna dois grupos: sol e lua. Quando um abre, o outro fecha.",
  ],
  handoff: [
    "Revezamento",
    "Um animal pode assumir o apoio que outro precisa abandonar. Prepare a troca antes de sair.",
  ],
  and: [
    "Duas condições",
    "Esta cancela só abre quando as duas placas indicadas estão ocupadas ao mesmo tempo.",
  ],
};
export const bounded = (value, min, max, fallback = min) =>
  Number.isInteger(value) && value >= min && value <= max ? value : fallback;
/** Apenas navegação editorial: não transfere histórico nem conclusões. */
export function updatedSintoniaCampaignIndex(id, saved) {
  const current = CAMPAIGN.findIndex((item) => item.id === id);
  if (current >= 0) return current;
  const old =
    (saved ? archivedSintoniaLevel(id, saved) : null) ??
    archivedSintoniaLevel(id, { contentRevision: "sintonia-content-4" }) ??
    archivedSintoniaLevel(id, { contentRevision: "sintonia-content-3" });
  const number = Number(old?.number);
  return Number.isInteger(number) && number >= 1 && number <= CAMPAIGN.length ? number - 1 : 0;
}

export function freshSintoniaData() {
  return {
    version: 1,
    rulesVersion: RULES_VERSION,
    contentRevision: CONTENT_REVISION,
    prefs: { advanced: false, rulesOpen: true, coordinates: false, autoAdvance: true },
    campaign: { lastId: null, completed: {}, sessions: {}, archivedCompleted: {} },
    archivedAttempts: {},
    endless: null,
    custom: null,
    learnedMechanics: [],
    events: [],
    lastView: { active: false, screen: "selection", mode: "campaign" },
  };
}

export function normalizeSintoniaData(value) {
  const data = freshSintoniaData();
  if (!value || value.version !== 1 || typeof value !== "object") return data;
  data.archivedAttempts =
    value.archivedAttempts &&
    typeof value.archivedAttempts === "object" &&
    !Array.isArray(value.archivedAttempts)
      ? clone(value.archivedAttempts)
      : {};
  data.prefs = {
    ...data.prefs,
    ...Object.fromEntries(
      Object.entries(value.prefs ?? {}).filter(
        ([key, val]) => key in data.prefs && typeof val === "boolean",
      ),
    ),
  };
  if (value.campaign && typeof value.campaign === "object") {
    data.campaign.lastId = typeof value.campaign.lastId === "string" ? value.campaign.lastId : null;
    data.campaign.completed =
      value.campaign.completed &&
      typeof value.campaign.completed === "object" &&
      !Array.isArray(value.campaign.completed)
        ? value.campaign.completed
        : {};
    data.campaign.archivedCompleted =
      value.campaign.archivedCompleted &&
      typeof value.campaign.archivedCompleted === "object" &&
      !Array.isArray(value.campaign.archivedCompleted)
        ? { ...value.campaign.archivedCompleted }
        : {};
    data.campaign.completed = { ...data.campaign.completed };
    for (const [id, completed] of Object.entries(data.campaign.completed)) {
      const current = CAMPAIGN.find((item) => item.id === id);
      const source =
        value.contentRevision === CONTENT_REVISION
          ? current
          : archivedSintoniaLevel(id, { contentRevision: value.contentRevision });
      const definitionKey =
        completed.definitionKey ?? (source ? sintoniaDefinitionKey(source) : null);
      if (!current || !definitionKey || definitionKey !== sintoniaDefinitionKey(current)) {
        data.campaign.archivedCompleted[`${value.contentRevision ?? "sintonia-content-1"}:${id}`] =
          {
            id,
            contentRevision: value.contentRevision ?? "sintonia-content-1",
            definitionKey,
            result: completed,
          };
        delete data.campaign.completed[id];
      } else data.campaign.completed[id] = { ...completed, definitionKey };
    }
    data.campaign.sessions =
      value.campaign.sessions &&
      typeof value.campaign.sessions === "object" &&
      !Array.isArray(value.campaign.sessions)
        ? value.campaign.sessions
        : {};
  }
  if (value.endless && typeof value.endless === "object" && value.endless.current?.level)
    data.endless = {
      ...value.endless,
      version: 1,
      baseSeed: bounded(value.endless.baseSeed, 0, 0xffffffff),
      startDifficulty: bounded(value.endless.startDifficulty, 0, 5),
      number: bounded(value.endless.number, 1, Number.MAX_SAFE_INTEGER, 1),
      solved: bounded(value.endless.solved, 0, Number.MAX_SAFE_INTEGER),
      recentSignatures: Array.isArray(value.endless.recentSignatures)
        ? value.endless.recentSignatures.filter((value) => typeof value === "string").slice(-24)
        : [],
      recentFamilies: Array.isArray(value.endless.recentFamilies)
        ? value.endless.recentFamilies.filter((value) => typeof value === "string").slice(-24)
        : typeof value.endless.current.level.family === "string"
          ? [value.endless.current.level.family]
          : [],
    };
  if (value.custom && typeof value.custom === "object") data.custom = value.custom;
  // Arquivos nunca são reinterpretados como fases reformuladas. O conteúdo fica inerte.
  for (const [id, saved] of Object.entries(data.campaign.sessions)) {
    const old = archivedSintoniaLevel(id, saved),
      current = CAMPAIGN.find((item) => item.id === id);
    if (
      !current ||
      !old ||
      !validateActiveSintoniaLevel(old).valid ||
      sintoniaDefinitionKey(old) !== sintoniaDefinitionKey(current)
    ) {
      const key = `campaign:${saved.contentRevision ?? value.contentRevision ?? "legacy"}:${id}`;
      data.archivedAttempts[key] ??= {
        kind: "campaign",
        id,
        source: "campaign.sessions",
        ...(!saved.level && old ? { level: persistableSintoniaLevel(old) } : {}),
      };
    }
  }
  for (const kind of ["endless", "custom"]) {
    const record = data[kind],
      old = kind === "endless" ? record?.current?.level : record?.level;
    if (old && !validateActiveSintoniaLevel(old).valid)
      data.archivedAttempts[`${kind}:${levelContentRevision(old)}:${old.id}`] = {
        kind,
        record: clone(record),
      };
  }
  data.learnedMechanics = previouslyLearnedSintoniaMechanics(value, CAMPAIGN).filter(
    (x) => typeof x === "string" && x in MECHANIC_TEXT,
  );
  data.events = Array.isArray(value.events) ? value.events.slice(-500) : [];
  if (value.lastView && typeof value.lastView === "object")
    data.lastView = {
      active: value.lastView.active === true,
      screen: value.lastView.screen === "play" ? "play" : "selection",
      mode: ["campaign", "endless", "custom", "archive"].includes(value.lastView.mode)
        ? value.lastView.mode
        : "campaign",
    };
  return data;
}

export function endlessOptions(
  startDifficulty,
  solved,
  learnedMechanics = [],
  recentSignatures = [],
  recentFamilies = [],
) {
  const difficulty = bounded(startDifficulty, 0, 5);
  return {
    difficulty,
    learnedMechanics: [...new Set(learnedMechanics)],
    recentSignatures: recentSignatures.slice(-24),
    recentFamilies: recentFamilies.filter((value) => typeof value === "string").slice(-24),
    maxStates: 120000,
    maxMs: 1600,
  };
}
