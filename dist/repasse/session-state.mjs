// Estado serializável e transições de sessão: não acessa DOM nem armazenamento do navegador.
import { CAMPAIGN } from "./campaign.mjs";
import {
  RULES_VERSION,
  initialState,
  validateState,
  transition,
  stateKey,
  isWon,
} from "./engine.mjs";
import { validDay } from "../daily-archive.mjs";

const clone = (value) => structuredClone(value);
const CONFIGURATIONS = ["original", "single", "corner", "four"];
export const bounded = (value, min, max, fallback = min) =>
  Number.isSafeInteger(value) && value >= min && value <= max ? value : fallback;
export const objectRecord = (value) => value && typeof value === "object" && !Array.isArray(value);
export const pieceConfigurations = (level) => [
  ...new Set(
    level.pieces.map((piece) =>
      piece.directions.length === 1
        ? "single"
        : piece.directions.length === 4
          ? "four"
          : (piece.directions.includes("left") && piece.directions.includes("right")) ||
              (piece.directions.includes("up") && piece.directions.includes("down"))
            ? "original"
            : "corner",
    ),
  ),
];
const campaignIdentity = (id) =>
  typeof id === "string" && /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$/.test(id);
const definitionKey = (level) =>
  JSON.stringify([
    level.version,
    level.rulesVersion,
    level.rows,
    level.cols,
    level.pieces,
    level.targets,
  ]);

export function freshRepasseData() {
  return {
    version: 1,
    rulesVersion: RULES_VERSION,
    prefs: { advanced: false, coordinates: false, autoAdvance: true },
    campaign: {
      lastId: null,
      completed: {},
      sessions: {},
      archive: { completed: {}, sessions: {}, lastId: null },
    },
    endless: null,
    custom: null,
    learnedConfigurations: ["original"],
    events: [],
    lastView: { active: false, screen: "selection", mode: "campaign", daily: false },
  };
}

export function normalizeRepasseData(value) {
  const data = freshRepasseData();
  if (!objectRecord(value)) return data;
  if (objectRecord(value.prefs))
    for (const key of Object.keys(data.prefs))
      if (typeof value.prefs[key] === "boolean") data.prefs[key] = value.prefs[key];
  if (objectRecord(value.campaign)) {
    const currentIds = new Set(CAMPAIGN.map((level) => String(level.id)));
    const prior = value.campaign;
    const last = prior.lastId;
    data.campaign.lastId = currentIds.has(String(last))
      ? CAMPAIGN.find((level) => String(level.id) === String(last)).id
      : null;
    const archive = objectRecord(prior.archive) ? prior.archive : {};
    // Mantém explícita a prioridade usada para recuperar a última fase arquivada.
    // prettier-ignore
    data.campaign.archive.lastId = archive.lastId ?? (last ?? null);
    for (const key of ["completed", "sessions"]) {
      const records = Object.assign(
        {},
        objectRecord(archive[key]) ? archive[key] : {},
        objectRecord(prior[key]) ? prior[key] : {},
      );
      for (const [id, item] of Object.entries(records)) {
        if (!campaignIdentity(id) || !objectRecord(item)) continue;
        // A identidade permanece estável na curadoria; ela não é deduzida da posição exibida.
        if (currentIds.has(id)) data.campaign[key][id] = item;
        else data.campaign.archive[key][id] = item;
      }
    }
  }
  if (objectRecord(value.endless)) {
    const run = value.endless;
    data.endless = {
      version: 1,
      baseSeed: bounded(run.baseSeed, 0, 0xffffffff),
      startDifficulty: bounded(run.startDifficulty, 0, 7),
      number: bounded(run.number, 0, Number.MAX_SAFE_INTEGER),
      solved: bounded(run.solved, 0, Number.MAX_SAFE_INTEGER),
      recentSignatures: Array.isArray(run.recentSignatures)
        ? run.recentSignatures.filter((x) => typeof x === "string").slice(-24)
        : [],
      recentFamilies: Array.isArray(run.recentFamilies)
        ? run.recentFamilies.filter((x) => typeof x === "string").slice(-24)
        : [],
      current: objectRecord(run.current) ? run.current : null,
    };
  }
  if (objectRecord(value.custom)) data.custom = value.custom;
  if (Array.isArray(value.learnedConfigurations))
    data.learnedConfigurations = [
      ...new Set([
        "original",
        ...value.learnedConfigurations.filter((x) => CONFIGURATIONS.includes(x)),
      ]),
    ];
  // Recupera configurações descobertas pelos marcos históricos estáveis, sem usar a nova posição visual.
  // Exportações antigas podem conter histórico sem o campo learnedConfigurations.
  const historicalRecords = [
    data.campaign.completed,
    data.campaign.sessions,
    data.campaign.archive.completed,
    data.campaign.archive.sessions,
  ];
  for (const [id, configuration] of [
    [201, "single"],
    [276, "corner"],
    [351, "four"],
  ]) {
    if (historicalRecords.some((records) => Object.hasOwn(records, id)))
      data.learnedConfigurations.push(configuration);
  }
  for (const candidate of [data.endless?.current?.level, data.custom?.level]) {
    if (
      Array.isArray(candidate?.pieces) &&
      candidate.pieces.every((piece) => Array.isArray(piece.directions))
    )
      data.learnedConfigurations.push(...pieceConfigurations(candidate));
  }
  data.learnedConfigurations = [...new Set(data.learnedConfigurations)];
  data.events = Array.isArray(value.events) ? value.events.filter(objectRecord).slice(-500) : [];
  if (objectRecord(value.lastView))
    data.lastView = {
      active: value.lastView.active === true,
      screen: value.lastView.screen === "play" ? "play" : "selection",
      mode: ["campaign", "endless", "custom"].includes(value.lastView.mode)
        ? value.lastView.mode
        : "campaign",
      daily: value.lastView.daily === true,
      dailyDay: validDay(value.lastView.dailyDay) ? value.lastView.dailyDay : null,
    };
  return data;
}

export function restoreRepasseSession(level, saved) {
  const empty = (issue) => ({
    commands: [],
    cursor: 0,
    states: [initialState(level)],
    assisted: false,
    failures: 0,
    winRecorded: false,
    restored: false,
    restoreIssue: issue ?? "",
  });
  if (!saved) return empty();
  const incompatible = () =>
    empty(
      "A tentativa salva não corresponde a esta fase. O progresso das fases concluídas foi preservado.",
    );
  if (
    !objectRecord(saved) ||
    saved.rulesVersion !== RULES_VERSION ||
    saved.levelVersion !== level.version ||
    saved.levelId !== level.id ||
    saved.definition !== definitionKey(level) ||
    !Array.isArray(saved.commands) ||
    saved.commands.length > level.pieces.length ||
    !Number.isInteger(saved.cursor) ||
    saved.cursor < 0 ||
    saved.cursor > saved.commands.length
  )
    return incompatible();
  try {
    const ids = new Set(level.pieces.map((piece) => piece.id));
    if (
      saved.commands.some((id) => typeof id !== "string" || !ids.has(id)) ||
      new Set(saved.commands).size !== saved.commands.length
    )
      return incompatible();
    const session = empty();
    let state = session.states[0];
    for (const id of saved.commands) {
      const next = transition(level, state, id);
      if (!next.changed) return incompatible();
      state = next.state;
      session.states.push(state);
    }
    if (
      !validateState(level, saved.state).valid ||
      stateKey(session.states[saved.cursor]) !== stateKey(saved.state)
    )
      return incompatible();
    return {
      ...session,
      commands: saved.commands.slice(),
      cursor: saved.cursor,
      assisted: saved.assisted === true,
      failures: bounded(saved.failures, 0, Number.MAX_SAFE_INTEGER),
      winRecorded: saved.winRecorded === true,
      restored: true,
    };
  } catch {
    return incompatible();
  }
}

export function serializeRepasseSession(level, session) {
  return {
    rulesVersion: RULES_VERSION,
    levelId: level.id,
    levelVersion: level.version,
    definition: definitionKey(level),
    commands: session.commands.slice(),
    cursor: session.cursor,
    state: clone(session.states[session.cursor]),
    assisted: session.assisted,
    failures: session.failures,
    winRecorded: session.winRecorded,
  };
}

export function commitRepasseCommand(level, session, pieceId) {
  const next = transition(level, session.states[session.cursor], pieceId);
  if (!next.changed) return { session, transition: next };
  return {
    session: {
      ...session,
      commands: [...session.commands.slice(0, session.cursor), pieceId],
      states: [...session.states.slice(0, session.cursor + 1), next.state],
      cursor: session.cursor + 1,
      restoreIssue: "",
    },
    transition: next,
  };
}

export function recordRepasseCompletion(
  data,
  level,
  session,
  mode,
  now = new Date().toISOString(),
) {
  if (!isWon(level, session.states[session.cursor])) return false;
  let previouslyRecorded = session.winRecorded;
  if (mode === "campaign") {
    const previous = data.campaign.completed[level.id];
    previouslyRecorded = previouslyRecorded || !!previous;
    data.campaign.completed[level.id] = {
      firstCompletedAt: previous?.firstCompletedAt ?? now,
      assisted: previous ? previous.assisted === true && session.assisted : session.assisted,
    };
  }
  if (mode === "endless" && data.endless?.current?.level?.id === level.id) {
    previouslyRecorded = previouslyRecorded || data.endless.current.completed === true;
    data.endless.current.completed = true;
  }
  session.winRecorded = true;
  if (previouslyRecorded) return false;
  if (mode === "endless" && data.endless)
    data.endless.solved = Math.min(
      Number.MAX_SAFE_INTEGER,
      bounded(data.endless.solved, 0, Number.MAX_SAFE_INTEGER) + 1,
    );
  return true;
}

export function endlessOptions(
  startDifficulty,
  solved,
  learnedConfigurations = ["original"],
  recentSignatures = [],
  recentFamilies = [],
) {
  const difficulty = bounded(startDifficulty, 0, 7);
  const learned = new Set(learnedConfigurations),
    threshold = { single: 2, corner: 4, four: 6 };
  const introduction = ["single", "corner", "four"].find(
    (key) => difficulty >= threshold[key] && !learned.has(key),
  );
  return {
    difficulty: introduction ? threshold[introduction] : difficulty,
    allowedConfigurations: introduction
      ? ["original", introduction]
      : [
          "original",
          ...["single", "corner", "four"].filter(
            (key) => difficulty >= threshold[key] && learned.has(key),
          ),
        ],
    ...(introduction ? { introduction } : {}),
    recentSignatures: recentSignatures.filter((x) => typeof x === "string").slice(-24),
    recentFamilies: recentFamilies.filter((x) => typeof x === "string").slice(-24),
  };
}
