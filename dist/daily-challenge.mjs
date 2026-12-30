// Mesmo dia civil e hash usados pelos jogos lógicos; nenhuma persistência paralela.
export function dailyChallenge(game, date = new Date(), count = 80) {
  const key = typeof game === "string" ? game.trim().toLowerCase() : "";
  if (!["light", "cut"].includes(key)) throw new RangeError("Jogo diário inválido.");
  if (!Number.isSafeInteger(count) || count < 1)
    throw new RangeError("O catálogo diário precisa ter ao menos uma fase.");
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const day = ["year", "month", "day"]
    .map((type) => parts.find((part) => part.type === type).value)
    .join("-");
  let hash = 2166136261;
  for (const character of `${key}:${day}`)
    hash = Math.imul(hash ^ character.charCodeAt(0), 16777619) >>> 0;
  return { game: key, day, index: hash % count };
}

/** Meio-dia UTC pertence à mesma data no fuso do desafio, sem usar o fuso do visitante. */
export function dailyChallengeForDay(game, day, count) {
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const date = new Date(`${day}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  const challenge = dailyChallenge(game, date, count);
  return challenge.day === day ? challenge : null; // Datas como 30/02 não viram 02/03.
}
