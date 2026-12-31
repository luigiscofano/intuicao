import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import {
  resultMarkup,
  createResultMotion,
  CONTEXTUAL_VICTORY_GAMES,
  contextualVictoryMarkup,
} from "../dist/result-motion.mjs";
import { victoryTilesMarkup } from "../dist/victory-tiles.mjs";
import { LOGIC_GAMES } from "../dist/logica/metadata.mjs";
const root = new URL("../", import.meta.url);
const baseline = "cdc5c756a340c7613c62cded00650ef98d267ec7";
const git = (path) =>
  execFileSync("git", ["show", `${baseline}:${path}`], { cwd: root, encoding: "utf8" });
const read = (path) => readFileSync(new URL(path, root), "utf8");
const oldCode = git("dist/result-motion.mjs").replace(
  /from '([^']+)'/g,
  (_, path) => `from '${new URL(path, new URL("dist/result-motion.mjs", root)).href}'`,
);
const old = await import(`data:text/javascript;base64,${Buffer.from(oldCode).toString("base64")}`);
const campaigns = [
  ...LOGIC_GAMES.filter((g) => g.id !== "divisa").map((g) => g.id),
  "light",
  "cut",
  "elo",
  "prumo",
  "pacto",
  "sintonia",
  "repasse",
];
assert.deepEqual([...CONTEXTUAL_VICTORY_GAMES].sort(), [...campaigns].sort());

const currentCampaigns = new Set([
  "light",
  "cut",
  "pacto",
  "sintonia",
  "repasse",
  "foz",
  "refugio",
  "renovo",
]);
for (const game of campaigns)
  test(`${game}: motivo próprio na vitória, falha e retry preservados`, () => {
    const html = resultMarkup(game, true);
    assert.match(html, /tile-victory/);
    assert.match(html, /Parabéns!/);
    const still = resultMarkup(game, true, { animate: false });
    if (currentCampaigns.has(game)) {
      assert(html.includes(`src="./platform-assets/game-emblems-v7/${game}.svg"`));
      assert.match(html, /v5-celebration-motion/);
      assert.match(html, /victory-tiles-animate/);
      assert.equal((html.match(/class="victory-tile victory-tile-/g) || []).length, 4);
      assert.match(still, /v5-celebration-static/);
      assert(still.includes(`src="./platform-assets/game-emblems-v7/${game}.svg"`));
      assert.doesNotMatch(html, /campaign-motion/);
    } else {
      assert.match(html, new RegExp(`campaign-motion-${game}`));
      assert.match(html, /campaign-motion-animate/);
      assert.equal((html.match(/class="victory-tile victory-tile-/g) || []).length, 0);
      assert.match(still, new RegExp(`campaign-motion-${game}`));
    }
    assert.match(html, /aria-hidden="true" focusable="false"/);
    assert.doesNotMatch(html, /celebration-overlay|game-victory-art|https?:/);
    assert.doesNotMatch(
      still,
      /campaign-motion-animate|v5-celebration-motion|victory-tiles-animate/,
    );
    assert.equal(resultMarkup(game, false), old.resultMarkup(game, false));
    assert.match(resultMarkup(game, true, { retry: true }), /data-result-retry/);
  });

function rig(getVictoryState) {
  let writes = 0,
    retries = 0,
    html = "";
  const classes = new Set(),
    timers = new Map();
  const button = { disabled: false };
  const host = {
    dataset: {},
    setAttribute() {},
    querySelector() {
      return html.includes("data-result-retry") ? button : null;
    },
    get innerHTML() {
      return html;
    },
    set innerHTML(value) {
      writes++;
      html = value;
    },
  };
  const surface = {
    offsetWidth: 100,
    classList: { add: (x) => classes.add(x), remove: (x) => classes.delete(x) },
  };
  const clock = {
    setTimeout(fn, ms) {
      const id = Symbol();
      timers.set(id, { fn, ms });
      return id;
    },
    clearTimeout: (id) => timers.delete(id),
  };
  const motion = createResultMotion(host, surface, clock, {
    getVictoryState,
    onRetry() {
      retries++;
    },
  });
  return {
    host,
    motion,
    classes,
    timers,
    button,
    get writes() {
      return writes;
    },
    get retries() {
      return retries;
    },
  };
}

test("vitória da campanha não altera palco, não espera timer e não se repete no mesmo estado", () => {
  const state = {},
    r = rig(() => state);
  r.motion.show("light", true);
  assert.equal(r.timers.size, 0);
  assert.equal(r.classes.size, 0);
  r.motion.show("light", true);
  assert.equal(r.writes, 1);
  r.motion.clear();
  r.motion.show("light", true);
  assert.match(r.host.innerHTML, /game-emblems-v7\/light\.svg/);
  assert.match(r.host.innerHTML, /v5-celebration-static/);
  assert.doesNotMatch(
    r.host.innerHTML,
    /campaign-motion-animate|v5-celebration-motion|victory-tiles-animate/,
  );
  assert.equal(r.timers.size, 0);
});
test("falha mantém feedback, permite retry imediato uma vez e limpa o ciclo", () => {
  const r = rig();
  r.motion.show("light", false);
  // O novo efeito é testado com DOM em level-feedback.test.mjs; não move o palco inteiro.
  assert.equal(r.classes.has("result-failure"), false);
  assert.equal(r.timers.size, 0);
  r.button.onclick();
  r.button.onclick();
  assert.equal(r.retries, 1);
  r.motion.clear();
  assert.equal(r.timers.size, 0);
  assert.equal(r.classes.size, 0);
  assert.equal(r.host.innerHTML, "");
});
test("DESVIO permanece exatamente igual, inclusive apresentação e ciclo", () => {
  for (const success of [true, false])
    for (const options of [{}, { winner: 1 }, { winner: 2 }, { animate: false }, { retry: true }]) {
      assert.equal(
        resultMarkup("desvio", success, options),
        old.resultMarkup("desvio", success, options),
      );
    }
  const r = rig();
  r.motion.show("desvio", true);
  assert.ok(r.classes.has("result-success"));
  assert.equal([...r.timers.values()][0].ms, 1100);
});
test("campanhas mantêm sua arte separada dos emblemas Versus autorizados depois", () => {
  assert.doesNotMatch(read("dist/result-motion.mjs"), /versus-victory-art/);
  assert.doesNotMatch(read("dist/versus-victory.mjs"), /victoryTilesMarkup|PARABÉNS/);
  assert.match(read("dist/versus/ui.mjs"), /renderVersusVictory/);
});
test("arte decorativa finita, local e com redução de movimento", () => {
  assert.match(victoryTilesMarkup(), /aria-hidden="true" focusable="false"/);
  // Os azulejos agora são PNGs locais; o contêiner e o movimento permanecem.
  assert.doesNotMatch(victoryTilesMarkup(), /<text|https?:/);
  assert.equal(
    (victoryTilesMarkup().match(/href="platform-assets\/tiles\/[^"]+\.png"/g) || []).length,
    4,
  );
  const css = read("dist/victory-tiles.css");
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /data-ui-reduced-motion='true'/);
  assert.doesNotMatch(css, /infinite|\.experiment|#scene|\.versus/);
  assert.doesNotMatch(read("dist/victory-tiles.mjs"), /localStorage|sessionStorage|fetch\(/);
});

test("doze motivos históricos continuam próprios e a V5 usa os oito emblemas locais aprovados", () => {
  const motifs = campaigns.map((game) => contextualVictoryMarkup(game));
  assert.equal(
    new Set(motifs.map((svg) => svg.replace(/campaign-motion-[a-z]+/g, "campaign-motion"))).size,
    12,
  );
  for (const markup of motifs) assert.doesNotMatch(markup, /https?:|<image|<text/);
  const actual = [...currentCampaigns].map(
    (game) => resultMarkup(game, true).match(/src="([^"]+game-emblems-v7[^"]+)"/)?.[1],
  );
  assert.equal(new Set(actual).size, 8);
  for (const url of actual) {
    assert(url && !url.includes("http"));
    assert(read("dist/" + url.replace(/^\.\//, "")).startsWith("<svg"));
  }
  const v5css = read("dist/v5-feedback.css");
  assert.match(v5css, /pointer-events:none/);
  assert.match(v5css, /prefers-reduced-motion:reduce/);
  assert.match(v5css, /data-ui-reduced-motion='true'/);
  assert.doesNotMatch(v5css, /infinite/);
  for (const game of ["divisa", "orbita"])
    assert.equal(
      (resultMarkup(game, true).match(/class="victory-tile victory-tile-/g) || []).length,
      4,
    );
  const css = read("dist/victory-tiles.css");
  assert.match(
    css,
    /@media\(prefers-reduced-motion:reduce\) \{ \.campaign-motion \* \{ animation: none !important;/,
  );
  assert.match(
    css,
    /html\[data-ui-reduced-motion='true'\] \.campaign-motion \* \{ animation: none !important;/,
  );
  assert.doesNotMatch(css, /infinite/);
});
