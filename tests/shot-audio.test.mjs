import { test } from "node:test";
import assert from "node:assert/strict";
import { createShotAudio, SHOT_AUDIO_KEY } from "../dist/shot-audio.mjs";

function fixture() {
  const storage = new Map();
  const plays = [];
  const watchers = new Map();
  const setter = {
    setValueAtTime() {},
    exponentialRampToValueAtTime() {},
    linearRampToValueAtTime() {},
  };
  const win = {
    localStorage: {
      getItem: (key) => storage.get(key),
      setItem: (key, value) => storage.set(key, value),
    },
    addEventListener: (type, listener) => watchers.set(type, listener),
    AudioContext: class {
      state = "running";
      currentTime = 5;
      constructor() {
        plays.push("context");
      }
      createOscillator() {
        return {
          frequency: setter,
          connect() {},
          disconnect() {},
          start: (time) => plays.push(["start", time]),
          stop: (time) => plays.push(["stop", time]),
        };
      }
      createGain() {
        return { gain: setter, connect() {}, disconnect() {} };
      }
    },
  };
  const checkbox = {
    addEventListener: (type, listener) => watchers.set(type, listener),
    change(value) {
      this.checked = value;
      watchers.get("change")();
    },
  };
  return { win, plays, checkbox, storage, watchers };
}

test("som começa desligado, sem criar contexto nem tocar ao ativar", async () => {
  const { win, plays, checkbox, storage } = fixture();
  const sound = createShotAudio(win);
  sound.bind(checkbox);
  assert.equal(checkbox.checked, false);
  await sound.play();
  checkbox.change(true);
  assert.deepEqual(plays, []);
  await sound.play();
  assert.deepEqual(plays, ["context", ["start", 5], ["stop", 5.095]]);
  assert.equal(storage.get(SHOT_AUDIO_KEY), "on");

  checkbox.change(false);
  assert.deepEqual(plays.at(-1), ["stop", undefined]);
  const calls = plays.length;
  await sound.play();
  assert.equal(plays.length, calls);
  assert.equal(storage.get(SHOT_AUDIO_KEY), "off");
});

test("preferência persiste sem reproduzir e o jogo pode operar sem Web Audio", async () => {
  const { win, plays, checkbox, storage, watchers } = fixture();
  storage.set(SHOT_AUDIO_KEY, "on");
  delete win.AudioContext;
  const sound = createShotAudio(win);
  sound.bind(checkbox);
  assert.equal(checkbox.checked, true);
  assert.deepEqual(plays, []);
  await assert.doesNotReject(sound.play());
  watchers.get("storage")({ key: SHOT_AUDIO_KEY, newValue: "off" });
  assert.equal(checkbox.checked, false);
});
