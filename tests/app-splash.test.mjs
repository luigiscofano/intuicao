import test from "node:test";
import assert from "node:assert/strict";
import { SPLASH_TIMING as timing, splashPose, shouldPlaySplash } from "../dist/app-splash.mjs";

test("a palavra conclui e permanece inteira por um segundo, sem acelerar o fim", () => {
  assert.ok(Math.abs(timing.wordStart + timing.wordDuration - 2.07) < 1e-9);
  assert.ok(
    Math.abs(timing.fadeStart - (timing.wordStart + timing.wordDuration) - timing.hold) < 1e-9,
  );
  const a = splashPose(2.1, 540, 1170),
    b = splashPose(3.06, 540, 1170);
  assert.equal(a.word.reveal, 1);
  assert.equal(a.opacity, 1);
  assert.deepEqual(a, b);
  assert.equal(splashPose(timing.total, 540, 1170).opacity, 0);
});
test("as doze partículas nascem no encaixe, com as quatro cores e sem repetição", () => {
  assert.equal(splashPose(timing.contact - 0.001, 390, 844).particles.length, 0);
  const burst = splashPose(timing.contact + 0.15, 390, 844).particles;
  assert.equal(burst.length, 12);
  assert.equal(new Set(burst.map((p) => p.color)).size, 4);
  assert.ok(burst.every((p) => p.opacity > 0 && p.opacity < 1 && p.radius < 2));
  assert.equal(splashPose(timing.contact + 0.41, 390, 844).particles.length, 0);
});
test("montagem mantém o original: quatro recortes, sem distorcer a palavra, centralizados", () => {
  for (const [w, h] of [
    [320, 568],
    [390, 844],
    [1366, 900],
  ]) {
    const pose = splashPose(2.5, w, h);
    assert.equal(pose.tiles.length, 4);
    assert.deepEqual(
      pose.tiles.map((t) => t.source),
      [
        [30, 30, 179, 178],
        [210, 30, 181, 178],
        [30, 210, 179, 181],
        [210, 210, 181, 181],
      ],
    );
    assert.ok(pose.tiles.every((tile) => tile.angle === 0 && tile.opacity === 1));
    const left = pose.tiles[0].x - pose.tiles[0].size / 2;
    const right = pose.word.x + pose.word.width;
    assert.ok(Math.abs((left + right) / 2 - w / 2) < 1);
    assert.ok(Math.abs(pose.word.width / pose.word.height - 1325 / 370) < 1e-9);
  }
});
test("apenas a raiz inicial é elegível; links, movimento reduzido e histórico ignoram abertura", () => {
  const url = (value) => new URL("https://example.test/intuicao/" + value);
  const base = { url: url(""), navigationType: "navigate" };
  assert(shouldPlaySplash(base));
  assert(shouldPlaySplash({ ...base, url: url("?app=1") }));
  for (const suffix of [
    "?game=light",
    "?game=cut&fase=2",
    "?category=logica",
    "?screen=settings",
    "?mesa=favorites",
    "#main",
    "?app=0",
    "?app=1&screen=profile",
  ]) {
    assert(!shouldPlaySplash({ ...base, url: url(suffix) }), suffix);
  }
  for (const key of ["manualReduce", "systemReduce", "hidden", "seen", "restored"])
    assert(!shouldPlaySplash({ ...base, [key]: true }), key);
  for (const navigationType of ["back_forward", "reload"])
    assert(!shouldPlaySplash({ ...base, navigationType }));
});

test("as peças são perceptíveis e deslocam-se desde o primeiro quadro, desacelerando ao encaixar", () => {
  const start = splashPose(0, 390, 844),
    next = splashPose(1 / 30, 390, 844),
    arrived = splashPose(timing.contact, 390, 844);
  assert.ok(start.tiles.every((tile) => tile.opacity >= 0.16));
  assert.ok(next.tiles[0].x > start.tiles[0].x && next.tiles[0].opacity > start.tiles[0].opacity);
  assert.ok(arrived.tiles.every((tile) => Math.abs(tile.angle) < 1e-9 && tile.opacity === 1));
});
