import test from "node:test";
import assert from "node:assert/strict";
import { CATEGORY_GAMES } from "../dist/category-navigation.mjs";
import { QUICK_RULES } from "../dist/approved-game-shell.mjs";
import { ILLUSTRATED_RULE_GAMES, quickRuleDiagram } from "../dist/quick-rule-diagrams.mjs";

test("os 15 jogos têm exatamente três regras ilustradas próprias sem recursos externos", () => {
  const games = Object.values(CATEGORY_GAMES).flat().sort();
  assert.equal(games.length, 15);
  assert.deepEqual([...ILLUSTRATED_RULE_GAMES].sort(), games);
  const art = new Set();
  for (const game of games) {
    assert.equal(QUICK_RULES[game].length, 3);
    for (let i = 0; i < 3; i++) {
      const svg = quickRuleDiagram(game, i);
      assert.match(svg, /^<svg viewBox="0 0 144 94"/);
      assert.match(svg, /aria-hidden="true" focusable="false"/);
      assert.doesNotMatch(svg, /<(?:image|script|foreignObject|animate)|\bhref=|\bon\w+=/i);
      assert.match(svg, /<(?:path|circle|ellipse|text)\b/);
      assert.ok(!art.has(svg), game + " " + i);
      art.add(svg);
    }
    assert.equal(quickRuleDiagram(game, 3), "");
  }
  assert.equal(art.size, 45);
  assert.equal(quickRuleDiagram("inexistente", 0), "");
});
